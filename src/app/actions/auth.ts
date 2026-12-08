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
import { LANG_COOKIE, isLang, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { isUiKey, t } from "@/lib/ui-strings";
import { authenticate } from "@/lib/credentials";
import { resendVerificationAction } from "./account";

export type AuthState = { error?: string; success?: string; throttled?: boolean };

/**
 * Validation messages are dictionary keys, translated at the point where the
 * error is returned so the form receives text in the language of the request.
 */
const signupSchema = z.object({
  name: z.string().trim().min(2, "auth.errName").max(60, "auth.errInvalid"),
  email: z.string().trim().toLowerCase().email("auth.errEmail"),
  password: z.string().min(6, "auth.errPasswordMin"),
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

function clientIp() {
  // Trust the proxy's X-Real-IP; never the first X-Forwarded-For entry (client-controlled).
  return clientIpFrom(headers());
}

export async function signupAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const lang = getLang();
  const parsed = signupSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: firstIssueMessage(parsed.error.errors, lang) };
  }

  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    // Do not confirm that the address is registered (that is an account-enumeration oracle).
    // The response is the same shape as a fresh signup; the owner of the address learns the truth
    // from their inbox, where the verification mail either arrives or says "you already have an
    // account" through the login page.
    return { success: t(lang, "auth.signupCheckInbox") };
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { name, email, passwordHash },
  });

  await createSession(user.id);

  // Best-effort: a mail outage must never block a signup that already created the account.
  try {
    await resendVerificationAction();
  } catch (e) {
    console.error("[mail] verification on signup failed:", e);
  }
  redirect("/dashboard");
}

export async function loginAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const lang = getLang();
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: firstIssueMessage(parsed.error.errors, lang) };
  }

  const { email, password } = parsed.data;
  const result = await authenticate(email, password, clientIp());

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

  cookies().set(LANG_COOKIE, next, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  revalidatePath("/", "layout");
}
