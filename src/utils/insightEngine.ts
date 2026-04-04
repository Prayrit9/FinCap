import { Expense, Limits, Insight } from "./types";
import { getPeriodStarts, sumExpensesSince } from "./dateHelpers";

/** Returns an array of contextual insights based on current expenses + limits. */
export function calculateInsights(
  expenses: Expense[],
  limits: Limits,
): Insight[] {
  const insights: Insight[] = [];
  const { dayStart, weekStart, monthStart } = getPeriodStarts();

  const monthlySpent = sumExpensesSince(expenses, monthStart);
  const weeklySpent = sumExpensesSince(expenses, weekStart);
  const dailySpent = sumExpensesSince(expenses, dayStart);

  // ── Budget threshold warnings ──────────────────────────────────────────────
  if (limits.monthlyLimit !== null && limits.monthlyLimit > 0) {
    const pct = (monthlySpent / limits.monthlyLimit) * 100;
    if (pct >= 90) {
      insights.push({
        id: "monthly-90",
        type: "danger",
        message: `You've spent ${pct.toFixed(0)}% of your monthly budget (₹${monthlySpent.toFixed(0)} / ₹${limits.monthlyLimit}).`,
      });
    } else if (pct >= 70) {
      insights.push({
        id: "monthly-70",
        type: "warning",
        message: `You've spent ${pct.toFixed(0)}% of your monthly budget. ₹${(limits.monthlyLimit - monthlySpent).toFixed(0)} remaining.`,
      });
    }
  }

  if (limits.weeklyLimit !== null && limits.weeklyLimit > 0) {
    const pct = (weeklySpent / limits.weeklyLimit) * 100;
    if (pct >= 90) {
      insights.push({
        id: "weekly-90",
        type: "danger",
        message: `Weekly budget is ${pct.toFixed(0)}% used. Only ₹${(limits.weeklyLimit - weeklySpent).toFixed(0)} left this week.`,
      });
    } else if (pct >= 70) {
      insights.push({
        id: "weekly-70",
        type: "warning",
        message: `You've used ${pct.toFixed(0)}% of your weekly budget.`,
      });
    }
  }

  if (limits.dailyLimit !== null && limits.dailyLimit > 0) {
    const pct = (dailySpent / limits.dailyLimit) * 100;
    if (pct >= 80) {
      insights.push({
        id: "daily-80",
        type: "warning",
        message: `You've spent ${pct.toFixed(0)}% of your daily budget today.`,
      });
    }
  }

  // ── Category breakdown ─────────────────────────────────────────────────────
  const thisMonthExpenses = expenses.filter((e) => e.createdAt >= monthStart);
  const categorySpend: Record<string, number> = {};
  thisMonthExpenses.forEach((e) => {
    categorySpend[e.category] = (categorySpend[e.category] || 0) + e.amount;
  });

  const sorted = Object.entries(categorySpend).sort((a, b) => b[1] - a[1]);
  if (sorted.length > 0) {
    const [topCat, topAmt] = sorted[0];
    insights.push({
      id: "top-category",
      type: "info",
      message: `${topCat} is your highest expense category this month (₹${topAmt.toFixed(0)}).`,
    });
  }

  // ── Week-over-week category increase >20% ──────────────────────────────────
  const prevWeekStart = weekStart - 7 * 24 * 60 * 60 * 1000;
  const prevWeekCat: Record<string, number> = {};
  const thisWeekCat: Record<string, number> = {};

  expenses
    .filter((e) => e.createdAt >= prevWeekStart && e.createdAt < weekStart)
    .forEach((e) => {
      prevWeekCat[e.category] = (prevWeekCat[e.category] || 0) + e.amount;
    });

  expenses
    .filter((e) => e.createdAt >= weekStart)
    .forEach((e) => {
      thisWeekCat[e.category] = (thisWeekCat[e.category] || 0) + e.amount;
    });

  Object.entries(thisWeekCat).forEach(([cat, thisAmt]) => {
    const prevAmt = prevWeekCat[cat] || 0;
    if (prevAmt > 0) {
      const pctChange = ((thisAmt - prevAmt) / prevAmt) * 100;
      if (pctChange > 20) {
        insights.push({
          id: `week-increase-${cat}`,
          type: "warning",
          message: `${cat} expenses increased by ${pctChange.toFixed(0)}% compared to last week.`,
        });
      }
    }
  });

  // ── Repeated expense detection (same note ≥3x this week) ──────────────────
  const recentNotes: Record<string, number> = {};
  expenses
    .filter((e) => e.createdAt >= weekStart && e.note && e.note.trim() !== "")
    .forEach((e) => {
      const key = e.note.trim().toLowerCase();
      recentNotes[key] = (recentNotes[key] || 0) + 1;
    });

  Object.entries(recentNotes).forEach(([note, count]) => {
    if (count >= 3) {
      insights.push({
        id: `repeat-${note}`,
        type: "info",
        message: `"${note}" appeared ${count} times this week. Consider creating a Quick Button for it.`,
      });
    }
  });

  return insights;
}

/** Build a plain-text summary of the last 30 days for the AI prompt. */
export function buildSpendingSummary(expenses: Expense[]): string {
  const now = Date.now();
  const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
  const sixtyDaysAgo = now - 60 * 24 * 60 * 60 * 1000;

  const thisMonth = expenses.filter((e) => e.createdAt >= thirtyDaysAgo);
  const prevMonth = expenses.filter(
    (e) => e.createdAt >= sixtyDaysAgo && e.createdAt < thirtyDaysAgo,
  );

  const totalThis = thisMonth.reduce((s, e) => s + e.amount, 0);
  const totalPrev = prevMonth.reduce((s, e) => s + e.amount, 0);

  const catSpend: Record<string, number> = {};
  thisMonth.forEach((e) => {
    catSpend[e.category] = (catSpend[e.category] || 0) + e.amount;
  });

  const catBreakdown = Object.entries(catSpend)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([c, a]) => `  - ${c}: ₹${a.toFixed(0)}`)
    .join("\n");

  const prevMonthChange =
    totalPrev > 0
      ? `${(((totalThis - totalPrev) / totalPrev) * 100).toFixed(1)}% vs previous 30 days`
      : "no data for previous period";

  return (
    `Expense Summary (last 30 days):\n` +
    `- Total spending: ₹${totalThis.toFixed(0)} (${prevMonthChange})\n` +
    `- Number of transactions: ${thisMonth.length}\n` +
    `- Spending by category:\n${catBreakdown || "  - No expenses"}\n`
  );
}
