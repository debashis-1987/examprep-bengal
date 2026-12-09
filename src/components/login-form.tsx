"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, type AuthState } from "@/app/actions/auth";
import { cn } from "@/lib/utils";
import { textLangProps, type Lang } from "@/lib/i18n";
import { t } from "@/lib/ui-strings";

const initial: AuthState = {};

export function LoginForm({ lang, next }: { lang: Lang; next?: string }) {
  const [state, formAction] = useActionState(loginAction, initial);
  const L = textLangProps(lang);

  return (
    <form action={formAction} className="space-y-4">
      {/* Carried through the POST so the action can honour ?next= after a successful login. */}
      <input type="hidden" name="next" value={next ?? ""} />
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
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" placeholder="••••••••" />
      </div>

      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
          {t(lang, "auth.forgotLink")}
        </Link>
      </div>

      <button type="submit" {...L} className={cn(L.className, "btn-primary w-full")}>
        {t(lang, "login.submit")}
      </button>

      <p {...L} className={cn(L.className, "text-center text-sm text-ink-500")}>
        {t(lang, "login.newHere")}{" "}
        <Link href="/signup" className="font-semibold text-brand-600 hover:text-brand-700">
          {t(lang, "login.createAccount")}
        </Link>
      </p>
    </form>
  );
}
