import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

/**
 * Single, generic login failure message. The same value is returned whether the
 * email does not exist or the password is wrong, so responses do not leak
 * account existence.
 */
export const INVALID_CREDENTIALS = "Invalid email or password.";
export const THROTTLED_MESSAGE = "Too many failed attempts. Please try again in 15 minutes.";

/** Max failed attempts per email+IP inside the throttle window. */
export const MAX_FAILED_ATTEMPTS = 5;
export const THROTTLE_WINDOW_MS = 15 * 60 * 1000;

/**
 * A real bcrypt hash used to equalise timing when the email is unknown:
 * comparing against this costs the same as comparing against a real user's
 * hash, so response timing does not reveal whether the account exists.
 */
export const DUMMY_HASH =
  "$2a$10$yyn3JKtZQzd3OGFYOU9jPui63t34g3/.9oUXqgLbd9l9O2am49Nx6";

export async function verifyPassword(
  password: string,
  passwordHash: string | null
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash ?? DUMMY_HASH);
}

/**
 * Decide the login outcome. Returns null on success, otherwise the single
 * generic error. Both "unknown email" and "wrong password" collapse here.
 */
export function loginErrorCode(userExists: boolean, passwordOk: boolean): string | null {
  return userExists && passwordOk ? null : INVALID_CREDENTIALS;
}

export type AuthenticateResult =
  | { ok: true; userId: string; role: string }
  | { ok: false; error: string; throttled: boolean };

/**
 * The full login decision shared by the server action and the verification
 * suite: throttling, constant-time-ish comparison (always runs bcrypt), a single
 * generic error for every failure, and failure bookkeeping. No session is
 * created here.
 */
export async function authenticate(
  email: string,
  password: string,
  ip: string
): Promise<AuthenticateResult> {
  const windowStart = new Date(Date.now() - THROTTLE_WINDOW_MS);
  const recentFailures = await prisma.loginAttempt.count({
    where: { email, ip, succeeded: false, createdAt: { gte: windowStart } },
  });
  if (recentFailures >= MAX_FAILED_ATTEMPTS) {
    return { ok: false, error: THROTTLED_MESSAGE, throttled: true };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const passwordOk = await verifyPassword(password, user?.passwordHash ?? null);
  const authed = Boolean(user) && passwordOk;

  await prisma.loginAttempt.create({ data: { email, ip, succeeded: authed } });

  if (!authed || !user) {
    return { ok: false, error: loginErrorCode(Boolean(user), passwordOk)!, throttled: false };
  }

  await prisma.loginAttempt.deleteMany({ where: { email, ip, succeeded: false } });
  return { ok: true, userId: user.id, role: user.role };
}

