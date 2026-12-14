import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/queries";
import { getStreak } from "@/lib/engagement";
import { prisma } from "@/lib/prisma";
import { Badge, EmptyState, ProgressBar, Stat } from "@/components/ui";
import { formatDateTime, percent } from "@/lib/utils";
import { VerifyBanner } from "@/components/account-forms";
import { getLang } from "@/lib/lang";
import { textLangProps } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { t, tf } from "@/lib/ui-strings";

export async function generateMetadata() {
  return { title: t(getLang(), "nav.dashboard") };
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [{ attempts, submitted, stats }, streak] = await Promise.all([
    getDashboardData(user.id),
    getStreak(prisma, user.id),
  ]);
  const active = attempts.filter((a) => a.status === "IN_PROGRESS");

  const lang = getLang();
  const L = textLangProps(lang);
  const longestDays = streak?.longestDays ?? 0;

  return (
    <div className="container-page py-10">
      {user.emailVerifiedAt ? null : (
        <div className="mb-6">
          <VerifyBanner lang={lang} />
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p {...L} className={cn(L.className, "text-sm font-medium text-ink-400")}>
            {t(lang, "dash.welcome")}
          </p>
          <h1 {...L} className={cn(L.className, "mt-0.5 text-3xl font-extrabold tracking-tight text-ink-900")}>
            {tf(lang, "dash.title", { name: user.name.split(" ")[0] })}
          </h1>
        </div>
        <Link href="/exams" {...L} className={cn(L.className, "btn-primary")}>
          {t(lang, "home.ctaTakeMock")}
        </Link>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          lang={lang}
          label={t(lang, "dash.statTests")}
          value={stats.totalTests}
          hint={t(lang, "dash.statTestsHint")}
        />
        <Stat
          lang={lang}
          label={t(lang, "dash.statAvg")}
          value={`${stats.avgScore}%`}
          hint={t(lang, "dash.statAvgHint")}
        />
        <Stat
          lang={lang}
          label={t(lang, "dash.statBest")}
          value={`${stats.bestScore}%`}
          hint={t(lang, "dash.statBestHint")}
        />
        <Stat
          lang={lang}
          label={t(lang, "dash.statStreak")}
          value={tf(lang, "dash.streakValue", { count: streak?.currentDays ?? 0 })}
          hint={tf(lang, longestDays === 1 ? "dash.statLongestOne" : "dash.statLongest", {
            count: longestDays,
          })}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50/60 px-5 py-4">
        <p {...L} className={cn(L.className, "text-sm font-semibold text-brand-800")}>
          {streak && streak.currentDays > 0
            ? tf(lang, "today.streak", { days: streak.currentDays })
            : t(lang, "dash.startStreak")}
        </p>
        <div className="flex gap-2">
          <Link href="/today" {...L} className={cn(L.className, "btn-primary !py-2 text-xs")}>
            {t(lang, "today.title")}
          </Link>
          <Link href="/mocks" {...L} className={cn(L.className, "btn-secondary !py-2 text-xs")}>
            {t(lang, "mocks.weeklyMock")}
          </Link>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <section>
          <h2 {...L} className={cn(L.className, "mb-4 text-lg font-extrabold tracking-tight text-ink-900")}>
            {t(lang, "dash.recentAttempts")}
          </h2>

          {attempts.length === 0 ? (
            <EmptyState
              lang={lang}
              title={t(lang, "dash.noAttempts")}
              description={t(lang, "dash.noAttemptsBody")}
              action={
                <Link href="/exams" {...L} className={cn(L.className, "btn-primary")}>
                  {t(lang, "home.ctaBrowseExams")}
                </Link>
              }
            />
          ) : (
            <div className="card divide-y divide-ink-100 overflow-hidden">
              {attempts.slice(0, 8).map((attempt) => {
                const pct = attempt.maxScore
                  ? Math.round((attempt.score / attempt.maxScore) * 100)
                  : 0;
                const isSubmitted = attempt.status === "SUBMITTED";
                const href = isSubmitted
                  ? `/attempts/${attempt.id}/result`
                  : `/attempts/${attempt.id}`;
                return (
                  <Link
                    key={attempt.id}
                    href={href}
                    className="flex items-center gap-4 px-5 py-4 transition hover:bg-ink-50/60"
                  >
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-xs font-bold text-brand-700">
                      {attempt.test.exam.shortName.slice(0, 4)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink-900">
                        {attempt.test.title}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-400">
                        {formatDateTime(attempt.startedAt, lang)}
                      </p>
                    </div>
                    {isSubmitted ? (
                      <div className="hidden w-28 sm:block">
                        <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-ink-500">
                          <span>{attempt.score}/{attempt.maxScore}</span>
                          <span>{pct}%</span>
                        </div>
                        <ProgressBar value={pct} tone={pct >= 60 ? "emerald" : pct >= 35 ? "amber" : "rose"} />
                      </div>
                    ) : (
                      <Badge tone="amber">{t(lang, "dash.inProgress")}</Badge>
                    )}
                    <svg className="shrink-0 text-ink-300" width="18" height="18" viewBox="0 0 24 24" fill="none">
                      <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Link>
                );
              })}
            </div>
          )}

          {active.length > 0 ? (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
              <p {...L} className={cn(L.className, "text-sm font-bold text-amber-900")}>
                {t(lang, "dash.unfinishedTitle")}
              </p>
              <p {...L} className={cn(L.className, "mt-1 text-sm text-amber-800/80")}>
                {tf(lang, "dash.unfinishedBody", { title: active[0].test.title })}
              </p>
              <Link
                href={`/attempts/${active[0].id}`}
                {...L}
                className={cn(L.className, "btn mt-3 bg-amber-600 text-white hover:bg-amber-700")}
              >
                {t(lang, "dash.resume")}
              </Link>
            </div>
          ) : null}
        </section>

        <aside className="space-y-5">
          <div className="card p-6">
            <h3
              {...L}
              className={cn(
                L.className,
                "text-sm font-bold text-ink-400",
                lang === "bn" ? undefined : "uppercase tracking-wide"
              )}
            >
              {t(lang, "dash.accuracy")}
            </h3>
            <div className="mt-4 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span {...L} className={cn(L.className, "text-ink-600")}>
                    {t(lang, "dash.correct")}
                  </span>
                  <span className="font-semibold text-ink-900">{stats.totalCorrect}</span>
                </div>
                <ProgressBar value={percent(stats.totalCorrect, stats.totalCorrect + stats.totalWrong)} tone="emerald" />
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span {...L} className={cn(L.className, "text-ink-600")}>
                    {t(lang, "dash.wrong")}
                  </span>
                  <span className="font-semibold text-ink-900">{stats.totalWrong}</span>
                </div>
                <ProgressBar value={percent(stats.totalWrong, stats.totalCorrect + stats.totalWrong)} tone="rose" />
              </div>
            </div>
            <p {...L} className={cn(L.className, "mt-4 text-xs leading-relaxed text-ink-400")}>
              {t(lang, "dash.accuracyFootnote")}{" "}
              <span className="font-semibold text-ink-600">
                {percent(stats.totalCorrect, stats.totalCorrect + stats.totalWrong)}%
              </span>
            </p>
          </div>

          <div className="card p-6">
            <h3
              {...L}
              className={cn(
                L.className,
                "text-sm font-bold text-ink-400",
                lang === "bn" ? undefined : "uppercase tracking-wide"
              )}
            >
              {t(lang, "dash.quickLinks")}
            </h3>
            <div className="mt-3 grid gap-2">
              <Link
                href="/exams"
                {...L}
                className={cn(L.className, "rounded-xl px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-50")}
              >
                → {t(lang, "dash.linkExamTracks")}
              </Link>
              <Link
                href="/notes"
                {...L}
                className={cn(L.className, "rounded-xl px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-50")}
              >
                → {t(lang, "home.ctaReadNotes")}
              </Link>
              <Link
                href="/bookmarks"
                {...L}
                className={cn(L.className, "rounded-xl px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-50")}
              >
                → {t(lang, "footer.bookmarked")}
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-6">
            <p {...L} className={cn(L.className, "text-sm font-bold text-brand-800")}>
              {t(lang, "dash.tip")}
            </p>
            <p {...L} className={cn(L.className, "mt-1.5 text-sm leading-relaxed text-brand-900/70")}>
              {t(lang, "dash.tipBody")}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
