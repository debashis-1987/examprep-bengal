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

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [{ attempts, submitted, stats }, streak] = await Promise.all([
    getDashboardData(user.id),
    getStreak(prisma, user.id),
  ]);
  const active = attempts.filter((a) => a.status === "IN_PROGRESS");

  const lang = getLang();

  return (
    <div className="container-page py-10">
      {user.emailVerifiedAt ? null : (
        <div className="mb-6">
          <VerifyBanner lang={lang} />
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-ink-400">Welcome back</p>
          <h1 className="mt-0.5 text-3xl font-extrabold tracking-tight text-ink-900">
            {user.name.split(" ")[0]}’s dashboard
          </h1>
        </div>
        <Link href="/exams" className="btn-primary">
          Take a mock test
        </Link>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Tests taken" value={stats.totalTests} hint="Submitted attempts" />
        <Stat label="Average score" value={`${stats.avgScore}%`} hint="Across all mocks" />
        <Stat label="Best score" value={`${stats.bestScore}%`} hint="Personal best" />
        <Stat
          label="Streak"
          value={`${streak?.currentDays ?? 0}d`}
          hint={`Longest ${streak?.longestDays ?? 0} day${(streak?.longestDays ?? 0) === 1 ? "" : "s"}`}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50/60 px-5 py-4">
        <p className="text-sm font-semibold text-brand-800">
          {streak && streak.currentDays > 0
            ? `${streak.currentDays}-day streak — don’t break it`
            : "Start a streak today — take the daily quiz"}
        </p>
        <div className="flex gap-2">
          <Link href="/today" className="btn-primary !py-2 text-xs">Today’s quiz</Link>
          <Link href="/mocks" className="btn-secondary !py-2 text-xs">Weekly mock</Link>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <section>
          <h2 className="mb-4 text-lg font-extrabold tracking-tight text-ink-900">
            Recent attempts
          </h2>

          {attempts.length === 0 ? (
            <EmptyState
              title="No attempts yet"
              description="Take your first mock test to see your scores and analytics here."
              action={
                <Link href="/exams" className="btn-primary">Browse exams</Link>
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
                      <Badge tone="amber">In progress</Badge>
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
              <p className="text-sm font-bold text-amber-900">You have an unfinished test</p>
              <p className="mt-1 text-sm text-amber-800/80">
                Resume “{active[0].test.title}” and submit it to record your score.
              </p>
              <Link href={`/attempts/${active[0].id}`} className="btn mt-3 bg-amber-600 text-white hover:bg-amber-700">
                Resume test
              </Link>
            </div>
          ) : null}
        </section>

        <aside className="space-y-5">
          <div className="card p-6">
            <h3 className="text-sm font-bold uppercase tracking-wide text-ink-400">
              Accuracy breakdown
            </h3>
            <div className="mt-4 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="text-ink-600">Correct answers</span>
                  <span className="font-semibold text-ink-900">{stats.totalCorrect}</span>
                </div>
                <ProgressBar value={percent(stats.totalCorrect, stats.totalCorrect + stats.totalWrong)} tone="emerald" />
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="text-ink-600">Wrong answers</span>
                  <span className="font-semibold text-ink-900">{stats.totalWrong}</span>
                </div>
                <ProgressBar value={percent(stats.totalWrong, stats.totalCorrect + stats.totalWrong)} tone="rose" />
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-ink-400">
              Accuracy across all submitted attempts:{" "}
              <span className="font-semibold text-ink-600">
                {percent(stats.totalCorrect, stats.totalCorrect + stats.totalWrong)}%
              </span>
            </p>
          </div>

          <div className="card p-6">
            <h3 className="text-sm font-bold uppercase tracking-wide text-ink-400">
              Quick links
            </h3>
            <div className="mt-3 grid gap-2">
              <Link href="/exams" className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-50">
                → Browse exam tracks
              </Link>
              <Link href="/notes" className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-50">
                → Read study notes
              </Link>
              <Link href="/bookmarks" className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-50">
                → Bookmarked questions
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-6">
            <p className="text-sm font-bold text-brand-800">Tip</p>
            <p className="mt-1.5 text-sm leading-relaxed text-brand-900/70">
              Attempt at least one full-length mock each week. Review every wrong
              answer the same day — that is where the real improvement happens.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
