/**
 * Returns start-of-day, start-of-week (Monday), and start-of-month timestamps.
 */
export function getPeriodStarts(): {
  dayStart: number;
  weekStart: number;
  monthStart: number;
} {
  const now = new Date();

  // Start of today (midnight local)
  const dayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();

  // Start of this week (Monday midnight)
  const dayOfWeek = now.getDay(); // 0=Sun, 1=Mon...
  const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const weekStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - diffToMonday,
  ).getTime();

  // Start of this month
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

  return { dayStart, weekStart, monthStart };
}

/**
 * Sum expenses that have createdAt >= since.
 */
export function sumExpensesSince(
  expenses: { amount: number; createdAt: number }[],
  since: number,
): number {
  return expenses
    .filter((e) => e.createdAt >= since)
    .reduce((sum, e) => sum + e.amount, 0);
}
