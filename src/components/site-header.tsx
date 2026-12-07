import Link from "next/link";
import { Logo } from "./logo";
import { logoutAction } from "@/app/actions/auth";
import { type CurrentUser } from "@/lib/auth";
import { initials } from "@/lib/utils";
import { MobileMenu } from "./mobile-menu";
import { LanguageToggle } from "./language-toggle";
import type { Lang } from "@/lib/i18n";

const nav = [
  { href: "/exams", label: "Exams" },
  { href: "/notes", label: "Study Notes" },
  { href: "/dashboard", label: "Dashboard" },
];

export function SiteHeader({ user, lang }: { user: CurrentUser | null; lang: Lang }) {
  return (
    <header className="sticky top-0 z-40 border-b border-ink-200/70 bg-white/80 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Logo />

        <nav className="hidden items-center gap-1 md:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-ink-600 transition hover:bg-ink-100 hover:text-ink-900"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageToggle lang={lang} />
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="hidden items-center gap-2 rounded-full border border-ink-200 py-1 pl-1 pr-3 transition hover:border-ink-300 sm:flex"
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white">
                  {initials(user.name)}
                </span>
                <span className="max-w-[8rem] truncate text-sm font-semibold text-ink-800">
                  {user.name}
                </span>
              </Link>
              {user.role === "ADMIN" ? (
                <Link href="/admin" className="btn-secondary hidden sm:inline-flex">
                  Admin
                </Link>
              ) : null}
              <form action={logoutAction} className="hidden sm:block">
                <button type="submit" className="btn-ghost">
                  Log out
                </button>
              </form>
              <MobileMenu user={user} />
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost hidden sm:inline-flex">
                Log in
              </Link>
              <Link href="/signup" className="btn-primary hidden sm:inline-flex">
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
