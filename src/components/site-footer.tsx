import Link from "next/link";
import { cn } from "@/lib/utils";
import { textLangProps, type Lang } from "@/lib/i18n";
import { t, tf, type UiKey } from "@/lib/ui-strings";
import { Logo } from "./logo";

// Footer tracks are a curated, query-free list on purpose: the footer renders inside the root
// layout, and a Prisma query here makes every page (including static ones) touch the database at
// build time, which breaks `next build` on an empty database. Keep this aligned with the catalogue.
const EXAM_TRACKS: Array<{ slug: string; label: string }> = [
  { slug: "wbssc-ssc", label: "WBSSC Group C & D" },
  { slug: "rrb-ntpc", label: "RRB NTPC" },
  { slug: "rrb-group-d", label: "RRB Group D" },
  { slug: "rrb-alp", label: "RRB ALP" },
];

export function SiteFooter({ signedIn = false, lang }: { signedIn?: boolean; lang: Lang }) {
  const L = textLangProps(lang);
  const headingClass = cn(
    L.className,
    "text-xs font-bold text-ink-400",
    lang === "bn" ? undefined : "uppercase tracking-wider"
  );

  return (
    <footer className="mt-20 border-t border-ink-200/70 bg-white">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo />
          <p {...L} className={cn(L.className, "mt-4 max-w-xs text-sm leading-relaxed text-ink-500")}>
            {t(lang, "footer.tagline")}
          </p>
        </div>

        <div>
          <p {...L} className={headingClass}>
            {t(lang, "footer.prepare")}
          </p>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-600">
            <FooterLink href="/today" lang={lang} label="footer.todaysQuiz" />
            <FooterLink href="/mocks" lang={lang} label="footer.weeklyMocks" />
            <FooterLink href="/current-affairs" lang={lang} label="footer.currentAffairs" />
            <FooterLink href="/exams" lang={lang} label="footer.allExams" />
            <FooterLink href="/notes" lang={lang} label="footer.studyNotes" />
            <FooterLink href="/dashboard" lang={lang} label="footer.myDashboard" />
          </ul>
        </div>

        <div>
          <p {...L} className={headingClass}>
            {t(lang, "footer.examTracks")}
          </p>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-600">
            {EXAM_TRACKS.map((track) => (
              <li key={track.slug}>
                <Link href={`/exams/${track.slug}`} lang="en" className="hover:text-brand-700">
                  {track.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p {...L} className={headingClass}>
            {t(lang, "footer.account")}
          </p>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-600">
            {signedIn ? (
              <>
                <FooterLink href="/dashboard" lang={lang} label="nav.dashboard" />
                <FooterLink href="/bookmarks" lang={lang} label="footer.bookmarked" />
                <FooterLink href="/notes" lang={lang} label="footer.studyNotes" />
              </>
            ) : (
              <>
                <FooterLink href="/login" lang={lang} label="nav.login" />
                <FooterLink href="/signup" lang={lang} label="footer.createAccount" />
                <FooterLink href="/bookmarks" lang={lang} label="footer.bookmarked" />
              </>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-ink-200/70">
        <nav
          aria-label={t(lang, "footer.siteLinks")}
          {...L}
          className={cn(L.className, "container-page flex flex-wrap items-center gap-x-5 gap-y-1 pt-4 text-xs text-ink-500")}
        >
          {(
            [
              ["/about", "footer.about"],
              ["/contact", "footer.contact"],
              ["/privacy", "footer.privacy"],
              ["/terms", "footer.terms"],
              ["/faq", "footer.faq"],
            ] as Array<[string, UiKey]>
          ).map(([href, label]) => (
            <Link key={href} href={href} className="hover:text-brand-700">
              {t(lang, label)}
            </Link>
          ))}
        </nav>
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-ink-400 sm:flex-row">
          <p {...L} className={L.className}>
            {tf(lang, "footer.copyright", { year: new Date().getFullYear() })}
          </p>
          <p {...L} className={L.className}>
            {t(lang, "footer.disclaimer")}
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterLink({ href, lang, label }: { href: string; lang: Lang; label: UiKey }) {
  const L = textLangProps(lang);
  return (
    <li>
      <Link href={href} {...L} className={cn(L.className, "hover:text-brand-700")}>
        {t(lang, label)}
      </Link>
    </li>
  );
}
