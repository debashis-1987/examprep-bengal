"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { BCRYPT_COST } from "@/lib/credentials";
import { takeThrottleToken, RESET_LIMIT, RESET_WINDOW_MS } from "@/lib/throttle";
import { clientIp } from "@/lib/client-ip";
import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { getLang } from "@/lib/lang";
import { isUiKey, t } from "@/lib/ui-strings";
import { consumeToken, issueToken } from "@/lib/email-tokens";
import { actionMail, sendMail, siteOrigin } from "@/lib/mail";

/**
 * Account mail: verify the address, and the reset flow that a forgotten password needs.
 *
 * Two rules shape everything here:
 *  - a request must not reveal whether an account exists (same message, always);
 *  - a mail failure must not turn a successful signup or request into an error page.
 */
export type MailState = { ok?: boolean; message?: string; error?: string };

const emailSchema = z.object({ email: z.string().trim().toLowerCase().email() });
const resetSchema = z.object({
  token: z.string().min(20),
  password: z.string().min(6, "auth.errPasswordMin"),
});

function genericSent(lang: Parameters<typeof t>[0]): MailState {
  return { ok: true, message: t(lang, "auth.mailSent") };
}

export async function sendVerify(userId: string, email: string, name: string): Promise<boolean> {
  const raw = await issueToken(userId, "VERIFY");
  if (!raw) return false;
  const url = `${siteOrigin()}/api/verify-email?token=${encodeURIComponent(raw)}`;
  const mail = actionMail({
    heading: langHeading.verify.name(name),
    body: langHeading.verify.body,
    cta: langHeading.verify.cta,
    url,
    footer: langHeading.verify.footer,
  });
  const res = await sendMail({ to: email, subject: langHeading.verify.subject, ...mail });
  if (!res.ok) console.error("[mail] verify send failed:", res.error);
  return res.ok;
}

/**
 * Sent when someone signs up with an address that already has an account. Without it the owner of
 * the address sees "check your inbox" and receives nothing — stuck, and unable to tell a typo from a
 * forgotten account.
 */
export async function sendAccountExistsMail(email: string, name: string): Promise<boolean> {
  const url = `${siteOrigin()}/login`;
  const mail = actionMail({
    heading: `${name}, আপনার অ্যাকাউন্ট আগেই আছে · You already have an account`,
    body:
      "এই ইমেল দিয়ে ExamPrep Bengal-এ আগেই একটি অ্যাকাউন্ট তৈরি হয়েছে, তাই নতুন করে কিছু তৈরি হয়নি। " +
      "লগইন করুন — পাসওয়ার্ড ভুলে গেলে লগইন পেজ থেকেই রিসেট করতে পারবেন।\n\n" +
      "This address already has an ExamPrep Bengal account, so nothing new was created. " +
      "Log in — if you have forgotten the password, the login page can reset it.",
    cta: "লগইন করুন · Log in",
    url,
    footer: "আপনি চেষ্টা করেননি? এই মেলটি উপেক্ষা করুন। · Didn't try this? Ignore this mail.",
  });
  const res = await sendMail({
    to: email,
    subject: "আপনার অ্যাকাউন্ট আগেই আছে · You already have an account",
    ...mail,
  });
  if (!res.ok) console.error("[mail] account-exists send failed:", res.error);
  return res.ok;
}

const langHeading = {
  verify: {
    subject: "আপনার ইমেল যাচাই করুন · Verify your email",
    name: (n: string) => `${n}, আপনার ইমেল যাচাই করুন`,
    body:
      "ExamPrep Bengal-এ নিবন্ধনের জন্য ধন্যবাদ। নিচের বোতামে ক্লিক করলে আপনার ইমেল যাচাই হবে — " +
      "এর ফলে পাসওয়ার্ড ভুলে গেলে আপনি সেটি রিসেট করতে পারবেন। লিংকটি ২৪ ঘণ্টা সক্রিয়।\n\n" +
      "Thanks for signing up. Confirm your address so you can reset your password if you ever " +
      "forget it. The link works for 24 hours.",
    cta: "ইমেল যাচাই করুন · Verify email",
    footer:
      "আপনি এই ইমেল চাননি? উপেক্ষা করুন, অ্যাকাউন্ট কাজ করবে। · Didn't ask for this? Ignore it — your account still works.",
  },
  reset: {
    subject: "পাসওয়ার্ড রিসেট · Reset your password",
    body:
      "আপনার অ্যাকাউন্টের পাসওয়ার্ড নতুন করে বসাতে নিচের বোতামে ক্লিক করুন। লিংকটি ১ ঘণ্টা সক্রিয়, " +
      "এবং একবারই ব্যবহার করা যাবে।\n\n" +
      "Click below to choose a new password. The link is valid for one hour and can be used once.",
    cta: "নতুন পাসওয়ার্ড দিন · Set a new password",
    footer:
      "আপনি অনুরোধ করেননি? এই মেলটি উপেক্ষা করুন; পাসওয়ার্ড বদলাবে না। · If you didn't ask, ignore this mail.",
  },
};

/** Signed-in user asks for the verification mail again. */
export async function resendVerificationAction(): Promise<MailState> {
  const lang = await getLang();
  const user = await getCurrentUser();
  if (!user) return { error: t(lang, "auth.errInvalidCredentials") };
  const row = await prisma.user.findUnique({ where: { id: user.id }, select: { emailVerifiedAt: true } });
  if (row?.emailVerifiedAt) return { ok: true, message: t(lang, "auth.mailAlreadyVerified") };
  const sent = await sendVerify(user.id, user.email, user.name);
  return sent ? { ok: true, message: t(lang, "auth.mailSent") } : { error: t(lang, "auth.mailFailed") };
}

/** Form-shaped wrapper so the dashboard banner can use useFormState like the other forms. */
export async function resendVerificationFormAction(
  _prev: MailState,
  _formData: FormData
): Promise<MailState> {
  return resendVerificationAction();
}

/** Forgot-password: always answers the same thing, whether or not the address exists. */
export async function forgotPasswordAction(_prev: MailState, formData: FormData): Promise<MailState> {
  const lang = await getLang();

  // A reset request sends a mail to an address somebody typed. Rate limited per caller so the form
  // cannot be used to bomb an inbox, and counted in the database so serverless instances agree.
  const allowed = await takeThrottleToken(
    `forgot:${clientIp(await headers())}`,
    RESET_LIMIT,
    RESET_WINDOW_MS
  );
  if (!allowed) return { error: t(lang, "auth.errThrottled") };
  const parsed = emailSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message;
    return { error: isUiKey(message) ? t(lang, message) : t(lang, "auth.errEmail") };
  }
  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, email: true, name: true },
  });
  if (user) {
    const raw = await issueToken(user.id, "RESET");
    if (raw) {
      const url = `${siteOrigin()}/reset-password?token=${encodeURIComponent(raw)}`;
      const mail = actionMail({
        heading: "পাসওয়ার্ড রিসেট · Reset your password",
        body: langHeading.reset.body,
        cta: langHeading.reset.cta,
        url,
        footer: langHeading.reset.footer,
      });
      const res = await sendMail({ to: user.email, subject: langHeading.reset.subject, ...mail });
      if (!res.ok) console.error("[mail] reset send failed:", res.error);
    }
  }
  return genericSent(lang);
}

/** Reset with a token: sets the password, proves the address, and ends every existing session. */
export async function resetPasswordAction(_prev: MailState, formData: FormData): Promise<MailState> {
  const lang = await getLang();
  const parsed = resetSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message;
    return { error: isUiKey(message) ? t(lang, message) : t(lang, "auth.errInvalid") };
  }
  const userId = await consumeToken(parsed.data.token, "RESET");
  if (!userId) return { error: t(lang, "auth.errLinkExpired") };

  const passwordHash = await bcrypt.hash(parsed.data.password, BCRYPT_COST);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      // Opening the mail proves the address, so a reset also marks it verified.
      data: { passwordHash, emailVerifiedAt: new Date() },
    }),
    // Every other device is logged out: a reset is also what you do when the account may be
    // compromised, and a live session on the old password would defeat that.
    prisma.session.deleteMany({ where: { userId } }),
  ]);
  redirect("/login?reset=1");
}
