/**
 * Reddit-style time-decayed "hot" ranking.
 *
 * A deal's rank is the log of its net score plus a linear time term, which means
 * an older deal needs exponentially more votes to hold its position. `GRAVITY`
 * is the number of seconds it takes for a deal to fall one "log point" — roughly
 * 12.5 hours here, tuned tighter than Reddit's 45,000s because bargains go stale
 * fast and the front page should turn over within a day.
 */
const GRAVITY = 45000;
const EPOCH = Date.UTC(2024, 0, 1) / 1000;

export function hotScore(score: number, createdAt: Date): number {
  const order = Math.log10(Math.max(Math.abs(score), 1));
  const sign = score > 0 ? 1 : score < 0 ? -1 : 0;
  const seconds = createdAt.getTime() / 1000 - EPOCH;
  return Number((sign * order + seconds / GRAVITY).toFixed(7));
}

/**
 * Wilson lower bound — used for the "Top" listing so a deal with 40/42 upvotes
 * outranks one with 5/5 rather than the other way around.
 */
export function wilsonScore(up: number, down: number): number {
  const n = up + down;
  if (n === 0) return 0;
  const z = 1.281551565545; // 80% confidence
  const p = up / n;
  const left = p + (z * z) / (2 * n);
  const right = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return (left - right) / (1 + (z * z) / n);
}
