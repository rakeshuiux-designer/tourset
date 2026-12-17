import "server-only";

import { prisma } from "@/lib/db";

/**
 * Atomically increments a named counter and returns the new value.
 * Used to build human-friendly references like ENQ-2026-0001.
 */
export async function nextCounter(key: string) {
  const counter = await prisma.counter.upsert({
    where: { key },
    update: { value: { increment: 1 } },
    create: { key, value: 1 },
  });
  return counter.value;
}

export function formatReference(prefix: string, value: number, year = new Date().getFullYear()) {
  return `${prefix}-${year}-${String(value).padStart(4, "0")}`;
}

export async function nextReference(prefix: string) {
  const year = new Date().getFullYear();
  const value = await nextCounter(`${prefix}-${year}`);
  return formatReference(prefix, value, year);
}
