import Link from "next/link";
import { Logo } from "./logo";

export function SiteFooter({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <footer className="mt-20 border-t border-ink-200/70 bg-white">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-500">
            Practice smarter for West Bengal civil service, staff selection and
            bank recruitment exams.
          </p>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-400">
            Prepare
          </p>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-600">
            <li><Link href="/today" className="hover:text-brand-700">Today’s quiz</Link></li>
            <li><Link href="/mocks" className="hover:text-brand-700">Weekly mocks</Link></li>
            <li><Link href="/current-affairs" className="hover:text-brand-700">Current affairs</Link></li>
            <li><Link href="/exams" className="hover:text-brand-700">All exams</Link></li>
            <li><Link href="/notes" className="hover:text-brand-700">Study notes</Link></li>
            <li><Link href="/dashboard" className="hover:text-brand-700">My dashboard</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-400">
            Exam tracks
          </p>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-600">
            <li><Link href="/exams/wbpsc-wbcs" className="hover:text-brand-700">WBCS Prelims</Link></li>
            <li><Link href="/exams/wbssc-ssc" className="hover:text-brand-700">WBSSC Group C &amp; D</Link></li>
            <li><Link href="/exams/ibps-po" className="hover:text-brand-700">IBPS PO / Clerk</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-400">
            Account
          </p>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-600">
            {signedIn ? (
              <>
                <li><Link href="/dashboard" className="hover:text-brand-700">Dashboard</Link></li>
                <li><Link href="/bookmarks" className="hover:text-brand-700">Bookmarked questions</Link></li>
                <li><Link href="/notes" className="hover:text-brand-700">Study notes</Link></li>
              </>
            ) : (
              <>
                <li><Link href="/login" className="hover:text-brand-700">Log in</Link></li>
                <li><Link href="/signup" className="hover:text-brand-700">Create account</Link></li>
                <li><Link href="/bookmarks" className="hover:text-brand-700">Bookmarked questions</Link></li>
              </>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-ink-200/70">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-ink-400 sm:flex-row">
          <p>© {new Date().getFullYear()} ExamPrep Bengal. A practice platform for aspirants.</p>
          <p>Not affiliated with WBPSC, WBSSC or IBPS.</p>
        </div>
      </div>
    </footer>
  );
}
