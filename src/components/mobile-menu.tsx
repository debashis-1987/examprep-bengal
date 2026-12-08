"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { type CurrentUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";
import { textLangProps, type Lang } from "@/lib/i18n";
import { t, type UiKey } from "@/lib/ui-strings";

const nav: Array<{ href: string; label: UiKey }> = [
  { href: "/today", label: "nav.today" },  // same label as the desktop nav
  { href: "/mocks", label: "nav.mocks" },
  { href: "/current-affairs", label: "nav.currentAffairs" },
  { href: "/exams", label: "nav.exams" },
  { href: "/notes", label: "nav.notes" },
  { href: "/dashboard", label: "nav.dashboard" },
];

const itemClass =
  "rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-100";

/**
 * The language arrives as a prop from the server header; this client component
 * never reads the `ep_lang` cookie itself.
 */
export function MobileMenu({ user, lang }: { user: CurrentUser | null; lang: Lang }) {
  const [open, setOpen] = useState(false);
  const L = textLangProps(lang);

  // Escape closes, and the page behind must not scroll while the sheet is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label={t(lang, "nav.openMenu")}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="grid h-9 w-9 place-items-center rounded-lg border border-ink-200 text-ink-600"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          {open ? (
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          ) : (
            <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          )}
        </svg>
      </button>

      {open ? (
        <div
          className="fixed inset-0 top-16 z-30 bg-ink-900/40"
          aria-hidden="true"
          onClick={() => setOpen(false)}
        />
      ) : null}

      {open ? (
        <div className="fixed inset-x-0 top-16 z-40 max-h-[calc(100vh-4rem)] overflow-y-auto border-b border-ink-200 bg-white p-4 shadow-lift">
          <div className="flex flex-col gap-1">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                {...L}
                className={cn(L.className, itemClass)}
              >
                {t(lang, item.label)}
              </Link>
            ))}
            {user?.role === "ADMIN" ? (
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                {...L}
                className={cn(L.className, itemClass)}
              >
                {t(lang, "nav.admin")}
              </Link>
            ) : null}
            <div className="mt-2 border-t border-ink-100 pt-2">
              {user ? (
                <form action={logoutAction}>
                  <button
                    type="submit"
                    {...L}
                    className={cn(L.className, "w-full text-left", itemClass)}
                  >
                    {t(lang, "nav.logout")}
                  </button>
                </form>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    {...L}
                    className={cn(L.className, "block", itemClass)}
                  >
                    {t(lang, "nav.login")}
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setOpen(false)}
                    {...L}
                    className={cn(L.className, "block", itemClass)}
                  >
                    {t(lang, "nav.createAccount")}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
