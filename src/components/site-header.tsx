import Link from "next/link";
import { Logo } from "./logo";
import { logoutAction } from "@/app/actions/auth";
import { type CurrentUser } from "@/lib/auth";
import { initials } from "@/lib/utils";
import { MobileMenu } from "./mobile-menu";
import { LanguageToggle } from "./language-toggle";
import type { Lang } from "@/lib/i18n";

const nav = [
  { href: "/today", label: "Today" },
  { href: "/current-affairs", label: "Current affairs" },
  { href: "/mocks", label: "Weekly mocks" },
  { href: "/exams", label: "Exams" },
  { href: "/notes", label: "Study Notes" },
];

export function SiteHeader({ user, lang }: { user: CurrentUser | null; lang: Lang }) {
  return (
    <header className="sticky top-0 z-40 border-b border-ink-200/70 bg-white/80 backdrop-blur-md">
      {/* Single desktop breakpoint (lg = 1024px). Below it the nav collapses into
          the hamburger, so the header never has to fit Logo + nav + account
          controls + language toggle at once (~780px used to wrap into two lines). */}
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-6">
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-ink-600 transition hover:bg-ink-100 hover:text-ink-900"
              >
                {item.label}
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
                <Link href="/admin" className="btn-secondary hidden lg:inline-flex">
                  Admin
                </Link>
              ) : null}
              <form action={logoutAction} className="hidden lg:block">
                <button type="submit" className="btn-ghost">
                  Log out
                </button>
              </form>
              <MobileMenu user={user} />
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost hidden lg:inline-flex">
                Log in
              </Link>
              <Link href="/signup" className="btn-primary hidden lg:inline-flex">
                Get started
              </Link>
              <MobileMenu user={null} />
            </>
          )}
        </div>
      </div>
    </header>
  );
}
