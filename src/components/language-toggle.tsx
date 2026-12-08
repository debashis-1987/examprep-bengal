"use client";

import { useFormStatus } from "react-dom";
import { setLangAction } from "@/app/actions/auth";
import type { Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { t } from "@/lib/ui-strings";

function Switch({ target, active, label, title }: { target: Lang; active: Lang; label: string; title: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name="lang"
      value={target}
      title={title}
      aria-pressed={active === target}
      disabled={pending}
      lang={target}
      className={cn(
        "rounded-md px-2 py-1 text-xs font-semibold transition",
        target === "bn" && "bn",
        active === target
          ? "bg-brand-600 text-white"
          : "text-ink-500 hover:bg-ink-100 hover:text-ink-800",
        pending && "opacity-60"
      )}
    >
      {label}
    </button>
  );
}

/** EN / বাং switch that persists the choice in the `ep_lang` cookie. */
export function LanguageToggle({ lang }: { lang: Lang }) {
  return (
    <form action={setLangAction} className="flex items-center rounded-lg border border-ink-200 p-0.5">
      <span className="sr-only" lang={lang}>
        {t(lang, "lang.label")}
      </span>
      <Switch target="en" active={lang} label="EN" title={t(lang, "lang.english")} />
      <Switch target="bn" active={lang} label="বাং" title={t(lang, "lang.bengali")} />
    </form>
  );
}
