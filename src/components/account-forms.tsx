"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  forgotPasswordAction,
  resetPasswordAction,
  resendVerificationFormAction,
  type MailState,
} from "@/app/actions/account";
import { cn } from "@/lib/utils";
import { textLangProps, type Lang } from "@/lib/i18n";
import { t } from "@/lib/ui-strings";

const initial: MailState = {};

function Notice({ state, lang, L }: { state: MailState; lang: Lang; L: ReturnType<typeof textLangProps> }) {
  if (state.error) {
    return (
      <p
        {...L}
        className={cn(L.className, "rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700")}
      >
        {state.error}
      </p>
    );
  }
  if (state.ok && state.message) {
    return (
      <p
        {...L}
        className={cn(L.className, "rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800")}
      >
        {state.message}
      </p>
    );
  }
  return null;
}

export function ForgotPasswordForm({ lang }: { lang: Lang }) {
  const [state, action] = useActionState(forgotPasswordAction, initial);
  const L = textLangProps(lang);
  return (
    <form action={action} className="space-y-4">
      <Notice state={state} lang={lang} L={L} />
      <div>
        <label htmlFor="email" {...L} className={cn(L.className, "label")}>
          {t(lang, "login.email")}
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" placeholder="you@example.com" />
      </div>
      <button type="submit" {...L} className={cn(L.className, "btn-primary w-full")}>
        {t(lang, "auth.forgotSubmit")}
      </button>
      <p {...L} className={cn(L.className, "text-center text-sm text-ink-500")}>
        <Link href="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          {t(lang, "auth.backToLogin")}
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ lang, token }: { lang: Lang; token: string }) {
  const [state, action] = useActionState(resetPasswordAction, initial);
  const L = textLangProps(lang);
  return (
    <form action={action} className="space-y-4">
      <Notice state={state} lang={lang} L={L} />
      <input type="hidden" name="token" value={token} />
      <div>
        <label htmlFor="password" {...L} className={cn(L.className, "label")}>
          {t(lang, "auth.newPassword")}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={6}
          className="input"
          placeholder="••••••••"
        />
      </div>
      <button type="submit" {...L} className={cn(L.className, "btn-primary w-full")}>
        {t(lang, "auth.resetSubmit")}
      </button>
    </form>
  );
}

export function VerifyBanner({ lang }: { lang: Lang }) {
  const [state, action] = useActionState(resendVerificationFormAction, initial);
  const L = textLangProps(lang);
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p {...L} className={cn(L.className, "text-sm font-medium text-amber-900")}>
          {state.ok && state.message ? state.message : t(lang, "auth.verifyBanner")}
        </p>
        <form action={action}>
          <button type="submit" {...L} className={cn(L.className, "rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-800")}>
            {t(lang, "auth.verifyButton")}
          </button>
        </form>
      </div>
      {state.error ? (
        <p {...L} className={cn(L.className, "mt-2 text-xs font-medium text-rose-700")}>
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
