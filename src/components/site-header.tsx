import Link from "next/link";
import { Logo } from "./logo";
import { logoutAction } from "@/app/actions/auth";
import { type CurrentUser } from "@/lib/auth";
import { cn, initials } from "@/lib/utils";
import { MobileMenu } from "./mobile-menu";
import { LanguageToggle } from "./language-toggle";
import { textLangProps, type Lang } from "@/lib/i18n";
import { t, type UiKey } from "@/lib/ui-strings";

const nav: Array<{ href: string; label: UiKey }> = [
  { href: "/today", label: "nav.today" },
  { href: "/current-affairs", label: "nav.currentAffairs" },
  { href: "/mocks", label: "nav.mocks" },
  { href: "/exams", label: "nav.exams" },
  { href: "/notes", label: "nav.notes" },
];

export function SiteHeader({ user, lang }: { user: CurrentUser | null; lang: Lang }) {
  const L = textLangProps(lang);
  return (
    <header className="sticky top-0 z-40 border-b border-ink-200/70 bg-white/80 backdrop-blur-md">
      {/* Single desktop breakpoint (lg = 1024px). Below it the nav collapses into
          the hamburger, so the header never has to fit Logo + nav + account
          controls + language toggle at once (~780px used to wrap into two lines). */}
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-6">
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex" aria-label={t(lang, "nav.primary")}>
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                {...L}
                className={cn(
                  L.className,
                  "whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-ink-600 transition hover:bg-ink-100 hover:text-ink-900"
                )}
              >
                {t(lang, item.label)}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <LanguageToggle lang={lang} />
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="hidden items-center gap-2 rounded-full border border-ink-200 py-1 pl-1 pr-3 transition hover:border-ink-300 lg:flex"
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white">
                  {initials(user.name)}
                </span>
                <span className="max-w-[8rem] truncate text-sm font-semibold text-ink-800">
                  {user.name}
                </span>
              </Link>
              {user.role === "ADMIN" ? (
                <Link
                  href="/admin"
                  {...L}
                  className={cn(L.className, "btn-secondary hidden lg:inline-flex")}
                >
                  {t(lang, "nav.admin")}
                </Link>
              ) : null}
              <form action={logoutAction} className="hidden lg:block">
                <button
                  type="submit"
                  {...L}
                  className={cn(L.className, "btn-ghost")}
                >
                  {t(lang, "nav.logout")}
                </button>
              </form>
              <MobileMenu user={user} lang={lang} />
            </>
          ) : (
            <>
              <Link
                href="/login"
                {...L}
                className={cn(L.className, "btn-ghost hidden lg:inline-flex")}
              >
                {t(lang, "nav.login")}
              </Link>
              <Link
                href="/signup"
                {...L}
                className={cn(L.className, "btn-primary hidden lg:inline-flex")}
              >
                {t(lang, "nav.getStarted")}
              </Link>
              <MobileMenu user={null} lang={lang} />
            </>
          )}
        </div>
      </div>
    </header>
  );
}
