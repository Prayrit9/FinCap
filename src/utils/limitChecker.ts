import { Expense, Limits } from "./types";
import { getPeriodStarts, sumExpensesSince } from "./dateHelpers";

export interface LimitCheckResult {
  allowed: boolean; // if strictMode, false when exceeded
  warnings: string[]; // messages for exceeded limits
  dailySpent: number;
  weeklySpent: number;
  monthlySpent: number;
  dailyRemaining: number | null;
  weeklyRemaining: number | null;
  monthlyRemaining: number | null;
}

export function checkLimits(
  expenses: Expense[],
  limits: Limits,
  newAmount: number,
): LimitCheckResult {
  const { dayStart, weekStart, monthStart } = getPeriodStarts();

  const dailySpent = sumExpensesSince(expenses, dayStart) + newAmount;
  const weeklySpent = sumExpensesSince(expenses, weekStart) + newAmount;
  const monthlySpent = sumExpensesSince(expenses, monthStart) + newAmount;

  const warnings: string[] = [];
  let exceeded = false;

  if (limits.dailyLimit !== null && dailySpent > limits.dailyLimit) {
    warnings.push(
      `Daily limit exceeded: ₹${dailySpent.toFixed(0)} / ₹${limits.dailyLimit}`,
    );
    exceeded = true;
  }

  if (limits.weeklyLimit !== null && weeklySpent > limits.weeklyLimit) {
    warnings.push(
      `Weekly limit exceeded: ₹${weeklySpent.toFixed(0)} / ₹${limits.weeklyLimit}`,
    );
    exceeded = true;
  }

  if (limits.monthlyLimit !== null && monthlySpent > limits.monthlyLimit) {
    warnings.push(
      `Monthly limit exceeded: ₹${monthlySpent.toFixed(0)} / ₹${limits.monthlyLimit}`,
    );
    exceeded = true;
  }

  const allowed = !(limits.strictMode && exceeded);

  return {
    allowed,
    warnings,
    dailySpent,
    weeklySpent,
    monthlySpent,
    dailyRemaining:
      limits.dailyLimit !== null
        ? Math.max(0, limits.dailyLimit - dailySpent + newAmount)
        : null,
    weeklyRemaining:
      limits.weeklyLimit !== null
        ? Math.max(0, limits.weeklyLimit - weeklySpent + newAmount)
        : null,
    monthlyRemaining:
      limits.monthlyLimit !== null
        ? Math.max(0, limits.monthlyLimit - monthlySpent + newAmount)
        : null,
  };
}

/**
 * Get current spending totals (without a new expense).
 */
export function getSpendingSummary(expenses: Expense[]) {
  const { dayStart, weekStart, monthStart } = getPeriodStarts();
  return {
    dailySpent: sumExpensesSince(expenses, dayStart),
    weeklySpent: sumExpensesSince(expenses, weekStart),
    monthlySpent: sumExpensesSince(expenses, monthStart),
  };
}
