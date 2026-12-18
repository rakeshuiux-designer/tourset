import "server-only";

import { prisma } from "@/lib/db";

/**
 * Shared rate limiter backed by the database, so limits survive across
 * serverless instances and regions. Falls back to an in-memory limiter only
 * if the database is unavailable.
 */
type LimitResult = { ok: true; remaining: number } | { ok: false; retryAfterMs: number };

const memory = new Map<string, { count: number; resetAt: number }>();

function memoryLimit(key: string, limit: number, windowMs: number): LimitResult {
  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || entry.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1 };
  }
  entry.count += 1;
  if (entry.count > limit) return { ok: false, retryAfterMs: entry.resetAt - now };
  return { ok: true, remaining: limit - entry.count };
}

export async function rateLimit(
  key: string,
  limit = 8,
  windowMs = 15 * 60 * 1000,
): Promise<LimitResult> {
  const now = new Date();

  try {
    const entry = await prisma.rateLimitEntry.upsert({
      where: { key },
      create: { key, count: 1, resetAt: new Date(now.getTime() + windowMs) },
      update: {},
    });

    if (entry.resetAt <= now) {
      await prisma.rateLimitEntry.update({
        where: { key },
        data: { count: 1, resetAt: new Date(now.getTime() + windowMs) },
      });
      return { ok: true, remaining: limit - 1 };
    }

    const updated = await prisma.rateLimitEntry.update({
      where: { key },
      data: { count: { increment: 1 } },
    });

    if (updated.count > limit) {
      return { ok: false, retryAfterMs: entry.resetAt.getTime() - now.getTime() };
    }

    // Opportunistic cleanup of expired entries.
    if (Math.random() < 0.05) {
      await prisma.rateLimitEntry.deleteMany({ where: { resetAt: { lt: now } } });
    }

    return { ok: true, remaining: limit - updated.count };
  } catch {
    return memoryLimit(key, limit, windowMs);
  }
}

export async function resetRateLimit(key: string) {
  memory.delete(key);
  try {
    await prisma.rateLimitEntry.deleteMany({ where: { key } });
  } catch {
    // best effort
  }
}
