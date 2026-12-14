const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

/** Enforces a 5-requests-per-10-minutes per-IP limit for the public contact endpoint. */
export function checkContactIpRateLimit(ip: string): boolean {
  const now = Date.now();
  const cur = rateBuckets.get(ip);
  if (!cur || cur.resetAt < now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (cur.count >= RATE_LIMIT_MAX) return false;
  cur.count += 1;
  return true;
}

/** Clears in-memory contact IP rate-limit buckets between test cases. */
export function resetContactRateLimitForTests(): void {
  rateBuckets.clear();
}
