/**
 * Best-effort in-memory rate limiter.
 * Per server instance only - a shared store (Upstash/Redis) is recommended
 * when deployed across multiple regions.
 */
type Entry = { count: number; resetAt: number };

const store = new Map<string, Entry>();

export function rateLimit(key: string, limit = 8, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || entry.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true as const, remaining: limit - 1 };
  }

  entry.count += 1;
  if (entry.count > limit) {
    return { ok: false as const, retryAfterMs: entry.resetAt - now };
  }
  return { ok: true as const, remaining: limit - entry.count };
}

export function resetRateLimit(key: string) {
  store.delete(key);
}
