import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/queries";
import { getStreak } from "@/lib/engagement";
import { prisma } from "@/lib/prisma";
import { Badge, EmptyState, ProgressBar, Stat } from "@/components/ui";
import { cn, formatDateTime, percent } from "@/lib/utils";
import { VerifyBanner } from "@/components/account-forms";
import { getLang } from "@/lib/lang";
import { textLangProps } from "@/lib/i18n";
import { t, tf } from "@/lib/ui-strings";

export async function generateMetadata() {
  const lang = await getLang();
  return {
    title: t(lang, "meta.dashboard.title"),
    description: t(lang, "meta.dashboard.description"),
  };
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [{ attempts, stats }, streak] = await Promise.all([
    getDashboardData(user.id),
    getStreak(prisma, user.id),
  ]);
  const active = attempts.filter((a) => a.status === "IN_PROGRESS");

  const lang = await getLang();
  const L = textLangProps(lang);
  const cls = (base: string) => cn(L.className, base);
  // Bengali has no letter case, and wide tracking breaks conjuncts.
  const eyebrow = lang === "bn" ? undefined : "uppercase tracking-wide";

  return (
    <div className="container-page py-10">
      {user.emailVerifiedAt ? null : (
        <div className="mb-6">
          <VerifyBanner lang={lang} />
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p {...L} className={cls("text-sm font-medium text-ink-400")}>
            {t(lang, "dashboard.welcome")}
          </p>
          <h1 {...L} className={cls("mt-0.5 text-3xl font-extrabold tracking-tight text-ink-900")}>
            {tf(lang, "dashboard.title", { name: user.name.split(" ")[0] })}
          </h1>
        </div>
        <Link href="/exams" className="btn-primary">
          {t(lang, "dashboard.takeMock")}
        </Link>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label={t(lang, "dashboard.testsTaken")}
          value={stats.totalTests}
          hint={t(lang, "dashboard.testsTakenHint")}
        />
        <Stat
          label={t(lang, "dashboard.avgScore")}
          value={`${stats.avgScore}%`}
          hint={t(lang, "dashboard.avgScoreHint")}
        />
        <Stat
          label={t(lang, "dashboard.bestScore")}
          value={`${stats.bestScore}%`}
          hint={t(lang, "dashboard.bestScoreHint")}
        />
        <Stat
          label={t(lang, "dashboard.streak")}
          value={`${streak?.currentDays ?? 0}d`}
          hint={tf(lang, "dashboard.longestHint", { days: streak?.longestDays ?? 0 })}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50/60 px-5 py-4">
        <p {...L} className={cls("text-sm font-semibold text-brand-800")}>
          {streak && streak.currentDays > 0
            ? tf(lang, "today.streak", { days: streak.currentDays })
            : t(lang, "dashboard.startStreak")}
        </p>
        <div className="flex gap-2">
          <Link href="/today" className="btn-primary !py-2 text-xs">
            {t(lang, "nav.todayQuiz")}
          </Link>
          <Link href="/mocks" className="btn-secondary !py-2 text-xs">
            {t(lang, "dashboard.weeklyMock")}
          </Link>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <section>
          <h2 {...L} className={cls("mb-4 text-lg font-extrabold tracking-tight text-ink-900")}>
            {t(lang, "dashboard.recent")}
          </h2>

          {attempts.length === 0 ? (
            <EmptyState
              title={t(lang, "dashboard.emptyTitle")}
              description={t(lang, "dashboard.emptyBody")}
              lang={lang}
              action={
                <Link href="/exams" className="btn-primary">
                  {t(lang, "dashboard.browseExams")}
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
                        {formatDateTime(attempt.startedAt)}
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
                      <Badge tone="amber">{t(lang, "dashboard.inProgress")}</Badge>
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
              <p {...L} className={cls("text-sm font-bold text-amber-900")}>
                {t(lang, "dashboard.unfinished")}
              </p>
              <p {...L} className={cls("mt-1 text-sm text-amber-800/80")}>
                {tf(lang, "dashboard.unfinishedBody", { title: active[0].test.title })}
              </p>
              <Link href={`/attempts/${active[0].id}`} className="btn mt-3 bg-amber-600 text-white hover:bg-amber-700">
                {t(lang, "dashboard.resume")}
              </Link>
            </div>
          ) : null}
        </section>

        <aside className="space-y-5">
          <div className="card p-6">
            <h3 {...L} className={cls(cn("text-sm font-bold text-ink-400", eyebrow))}>
              {t(lang, "dashboard.accuracyBreakdown")}
            </h3>
            <div className="mt-4 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span {...L} className={cls("text-ink-600")}>
                    {t(lang, "dashboard.correctAnswers")}
                  </span>
                  <span className="font-semibold text-ink-900">{stats.totalCorrect}</span>
                </div>
                <ProgressBar value={percent(stats.totalCorrect, stats.totalCorrect + stats.totalWrong)} tone="emerald" />
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span {...L} className={cls("text-ink-600")}>
                    {t(lang, "dashboard.wrongAnswers")}
                  </span>
                  <span className="font-semibold text-ink-900">{stats.totalWrong}</span>
                </div>
                <ProgressBar value={percent(stats.totalWrong, stats.totalCorrect + stats.totalWrong)} tone="rose" />
              </div>
            </div>
            <p {...L} className={cls("mt-4 text-xs leading-relaxed text-ink-400")}>
              {tf(lang, "dashboard.accuracyLine", {
                pct: percent(stats.totalCorrect, stats.totalCorrect + stats.totalWrong),
              })}
            </p>
          </div>

          <div className="card p-6">
            <h3 {...L} className={cls(cn("text-sm font-bold text-ink-400", eyebrow))}>
              {t(lang, "dashboard.quickLinks")}
            </h3>
            <div className="mt-3 grid gap-2">
              <Link href="/exams" className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-50">
                → {t(lang, "dashboard.linkExams")}
              </Link>
              <Link href="/notes" className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-50">
                → {t(lang, "dashboard.linkNotes")}
              </Link>
              <Link href="/bookmarks" className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-50">
                → {t(lang, "dashboard.linkBookmarks")}
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-6">
            <p {...L} className={cls("text-sm font-bold text-brand-800")}>
              {t(lang, "dashboard.tip")}
            </p>
            <p {...L} className={cls("mt-1.5 text-sm leading-relaxed text-brand-900/70")}>
              {t(lang, "dashboard.tipBody")}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
