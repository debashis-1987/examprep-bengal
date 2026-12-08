import Link from "next/link";
import { cn } from "@/lib/utils";
import { getExamCards } from "@/lib/queries";
import { textLangProps, type Lang } from "@/lib/i18n";
import { t, tf, type UiKey } from "@/lib/ui-strings";
import { Logo } from "./logo";

export async function SiteFooter({ signedIn = false, lang }: { signedIn?: boolean; lang: Lang }) {
  const L = textLangProps(lang);
  // Data-driven: a hardcoded track list kept advertising an exam the owner had hidden.
  const tracks = (await getExamCards()).slice(0, 4);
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
            {tracks.map((exam) => (
              <li key={exam.id}>
                <Link
                  href={`/exams/${exam.slug}`}
                  lang="en"
                  className="hover:text-brand-700"
                >
                  {exam.shortName}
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
