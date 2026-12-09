import { prisma } from "./prisma";

/**
 * Database-backed action throttle.
 *
 * Used by the flows that must not be floodable: signup (account spam, mail-bombing an inbox) and
 * password-reset requests (same). A count over a time window in the database behaves identically on
 * one container and on twenty serverless instances, which an in-process Map cannot do.
 *
 * Returns true when the caller may proceed (and records the attempt), false when the limit is hit.
 */
export async function takeThrottleToken(
  key: string,
  limit: number,
  windowMs: number
): Promise<boolean> {
  const since = new Date(Date.now() - windowMs);

  const used = await prisma.actionThrottle.count({ where: { key, createdAt: { gte: since } } });
  if (used >= limit) return false;

  await prisma.actionThrottle.create({ data: { key } });

  // Opportunistic cleanup keeps the table small without a cron of its own.
  await prisma.actionThrottle
    .deleteMany({ where: { key, createdAt: { lt: since } } })
    .catch(() => undefined);

  return true;
}

/** Same helper, phrased for the call sites that log instead of returning a UI message. */
export const SIGNUP_LIMIT = 5;
export const SIGNUP_WINDOW_MS = 60 * 60 * 1000;
export const RESET_LIMIT = 4;
export const RESET_WINDOW_MS = 60 * 60 * 1000;
