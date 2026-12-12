/** Daily free-render counter (spec §4.1): display-only, soft limit 20, resets by date. */
export const DAILY_LIMIT = 20;

export function todayIso(now: Date = new Date()): string {
  // Tashkent is UTC+5; reset at local midnight.
  const t = new Date(now.getTime() + 5 * 3600 * 1000);
  return t.toISOString().slice(0, 10);
}

export function effectiveUsed(used: number, resetAt: string, now: Date = new Date()): number {
  return resetAt === todayIso(now) ? used : 0;
}

export function creditsLeft(used: number, resetAt: string, now: Date = new Date()): number {
  return Math.max(0, DAILY_LIMIT - effectiveUsed(used, resetAt, now));
}

/** Returns the new counter values after `cost` successful generations. */
export function consume(used: number, resetAt: string, cost: number, now: Date = new Date()) {
  const base = effectiveUsed(used, resetAt, now);
  const next = base + cost;
  return { credits_used_today: next, credits_reset_at: todayIso(now), overLimit: next > DAILY_LIMIT };
}
