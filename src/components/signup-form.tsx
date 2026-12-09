"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signupAction, type AuthState } from "@/app/actions/auth";
import { cn } from "@/lib/utils";
import { textLangProps, type Lang } from "@/lib/i18n";
import { t } from "@/lib/ui-strings";

const initial: AuthState = {};

export function SignupForm({ lang }: { lang: Lang }) {
  const [state, formAction] = useActionState(signupAction, initial);
  const L = textLangProps(lang);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error ? (
        <p
          {...L}
          className={cn(
            L.className,
            "rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
          )}
        >
          {state.error}
        </p>
      ) : null}

      {state?.success ? (
        <p
          {...L}
          role="status"
          className={cn(
            L.className,
            "rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800"
          )}
        >
          {state.success}
        </p>
      ) : null}

      <div>
        <label htmlFor="name" {...L} className={cn(L.className, "label")}>
          {t(lang, "signup.name")}
        </label>
        <input id="name" name="name" type="text" autoComplete="name" required className="input" placeholder={t(lang, "signup.namePlaceholder")} />
      </div>

      <div>
        <label htmlFor="email" {...L} className={cn(L.className, "label")}>
          {t(lang, "login.email")}
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" placeholder="you@example.com" />
      </div>

      <div>
        <label htmlFor="password" {...L} className={cn(L.className, "label")}>
          {t(lang, "login.password")}
        </label>
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} className="input" placeholder={t(lang, "signup.passwordPlaceholder")} />
      </div>

      <button type="submit" {...L} className={cn(L.className, "btn-primary w-full")}>
        {t(lang, "signup.submit")}
      </button>

      <p {...L} className={cn(L.className, "text-center text-sm text-ink-500")}>
        {t(lang, "signup.haveAccount")}{" "}
        <Link href="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          {t(lang, "signup.login")}
        </Link>
      </p>
    </form>
  );
}
