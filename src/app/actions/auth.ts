"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { clientIp as clientIpFrom } from "@/lib/client-ip";
import { loginDestination } from "@/lib/auth-redirect";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { createSession, destroySession } from "@/lib/auth";
import { BCRYPT_COST } from "@/lib/credentials";
import { sendAccountExistsMail, sendVerify } from "./account";
import { takeThrottleToken, SIGNUP_LIMIT, SIGNUP_WINDOW_MS } from "@/lib/throttle";
import { LANG_COOKIE, isLang, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { isUiKey, t } from "@/lib/ui-strings";
import { authenticate } from "@/lib/credentials";

export type AuthState = { error?: string; success?: string; throttled?: boolean };

/**
 * Validation messages are dictionary keys, translated at the point where the
 * error is returned so the form receives text in the language of the request.
 */
const signupSchema = z.object({
  name: z.string().trim().min(2, "auth.errName").max(60, "auth.errInvalid"),
  email: z.string().trim().toLowerCase().email("auth.errEmail"),
  password: z.string().min(8, "auth.errPasswordMin"),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("auth.errEmail"),
  password: z.string().min(1, "auth.errPasswordRequired"),
});

/** Translate the first Zod issue, which carries a dictionary key as its message. */
function firstIssueMessage(errors: z.ZodIssue[], lang: Lang): string {
  const message = errors[0]?.message;
  return isUiKey(message) ? t(lang, message) : t(lang, "auth.errInvalid");
}

async function clientIp() {
  // Trust the proxy's X-Real-IP; never the first X-Forwarded-For entry (client-controlled).
  return clientIpFrom(await headers());
}

export async function signupAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const lang = await getLang();
  const parsed = signupSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: firstIssueMessage(parsed.error.issues, lang) };
  }

  const { name, email, password } = parsed.data;

  // Signup is anonymous and triggers a mail, so it is the easiest thing to flood (and to use for
  // mail-bombing a stranger's inbox). Five an hour per address, counted in the database.
  const allowed = await takeThrottleToken(`signup:${await clientIp()}`, SIGNUP_LIMIT, SIGNUP_WINDOW_MS);
  if (!allowed) {
    return { error: t(lang, "auth.errThrottled") };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    // Never confirm here that the address is registered — that is an account-enumeration oracle —
    // but do mail the owner, so a forgotten account is not a dead end (they get "log in / reset").
    // Both branches below return the identical response and neither signs anybody in, so the reply
    // is not a signal either way; the truth lives in the inbox.
    try {
      await sendAccountExistsMail(existing.email, existing.name);
    } catch (e) {
      console.error("[mail] account-exists on signup failed:", e);
    }
    return { success: t(lang, "auth.signupCheckInbox") };
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  const user = await prisma.user.create({
    data: { name, email, passwordHash },
  });

  // No session on signup: the response must look identical to the branch above. Clicking the
  // verification link is what signs the candidate in (see /api/verify-email).
  try {
    await sendVerify(user.id, user.email, user.name);
  } catch (e) {
    console.error("[mail] verification on signup failed:", e);
  }
  return { success: t(lang, "auth.signupCheckInbox") };
}

export async function loginAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const lang = await getLang();
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: firstIssueMessage(parsed.error.issues, lang) };
  }

  const { email, password } = parsed.data;
  const result = await authenticate(email, password, await clientIp());

  if (!result.ok) {
    return {
      error: t(
        lang,
        result.throttled ? "auth.errThrottled" : "auth.errInvalidCredentials"
      ),
      throttled: result.throttled,
    };
  }

  await createSession(result.userId);
  redirect(loginDestination(formData.get("next"), result.role));
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

export async function setLangAction(formData: FormData) {
  const next = formData.get("lang");
  if (!isLang(next)) return;

  const jar = await cookies();
  jar.set(LANG_COOKIE, next, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  revalidatePath("/", "layout");
}
