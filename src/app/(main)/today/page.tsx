import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getLang } from "@/lib/lang";
import { getStreak } from "@/lib/engagement";
import { prisma } from "@/lib/prisma";
import { getTodayQuizzes } from "@/lib/engagement-queries";
import { Badge, EmptyState, SectionHeading } from "@/components/ui";
import { StartTestButton } from "@/components/start-test-button";
import { VerifyBanner } from "@/components/account-forms";
import { cn } from "@/lib/utils";
import { textLangProps } from "@/lib/i18n";
import { t, tf } from "@/lib/ui-strings";
import { pageMetadata } from "@/lib/seo";

// Rendered per request: depends on the date, the session and live attempts.
export const dynamic = "force-dynamic";

export const metadata = pageMetadata({ path: "/today", title: "Today's quiz", description: "A fresh 10-question daily quiz for every exam, built automatically each day." });

export default async function TodayPage() {
  const user = await getCurrentUser();
  const lang = await getLang();
  const L = textLangProps(lang);
  const [quizzes, streak] = await Promise.all([
    getTodayQuizzes(user?.id ?? null),
    user ? getStreak(prisma, user.id) : Promise.resolve(null),
  ]);

  const today = new Date().toLocaleDateString(lang === "bn" ? "bn-IN" : "en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="container-page py-10">
      {user && !user.emailVerifiedAt ? (
        <div className="mb-6">
          <VerifyBanner lang={lang} />
        </div>
      ) : null}
      <SectionHeading
        eyebrow={today}
        title={t(lang, "today.title")}
        description={t(lang, "today.description")}
        lang={lang}
      />

      {streak && streak.currentDays > 0 ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50/60 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-600 text-lg font-extrabold text-white">
              {streak.currentDays}
            </span>
            <div>
              <p
                {...L}
                className={cn(L.className, "text-sm font-bold text-brand-800")}
              >
                {tf(lang, "today.streak", { days: streak.currentDays })}
              </p>
              <p
                {...L}
                className={cn(L.className, "text-xs text-brand-900/60")}
              >
                {tf(lang, "today.personalBest", { days: streak.longestDays })}
              </p>
            </div>
          </div>
          <Link
            href="/dashboard"
            {...L}
            className={cn(
              L.className,
              "text-sm font-semibold text-brand-700 hover:text-brand-800"
            )}
          >
            {t(lang, "today.viewDashboard")}
          </Link>
        </div>
      ) : null}

      {quizzes.length === 0 ? (
        <div className="mt-9">
          <EmptyState
            title={t(lang, "today.emptyTitle")}
            description={t(lang, "today.emptyDescription")}
            lang={lang}
            action={
              <Link href="/exams" {...L} className={cn(L.className, "btn-primary")}>
                {t(lang, "today.emptyAction")}
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {quizzes.map(({ exam, test, attempt, yesterdayRank, yesterdayAttempts }) => {
            const solved = attempt?.status === "SUBMITTED";
            return (
              <div key={exam.id} className="card flex flex-col p-6">
                <div className="flex items-center justify-between">
                  <Badge tone="brand">{exam.shortName}</Badge>
                  <span
                    {...L}
                    className={cn(L.className, "text-[11px] font-medium text-ink-400")}
                  >
                    {tf(lang, "today.qDuration", {
                      count: test.questionCount,
                      minutes: test.durationMinutes,
                    })}
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold leading-snug text-ink-900">{exam.name}</h3>
                <p
                  {...L}
                  className={cn(L.className, "mt-1.5 flex-1 text-sm leading-relaxed text-ink-500")}
                >
                  {solved
                    ? tf(lang, "today.solvedScore", {
                        score: attempt.score,
                        max: attempt.maxScore,
                      })
                    : t(lang, "today.startHint")}
                </p>

                {yesterdayRank ? (
                  <p
                    {...L}
                    className={cn(L.className, "mt-3 text-xs font-medium text-ink-500")}
                  >
                    {tf(lang, "today.yesterdayRank", {
                      rank: yesterdayRank,
                      total: yesterdayAttempts,
                    })}
                  </p>
                ) : null}

                <div className="mt-4">
                  {solved ? (
                    <div className="flex gap-2">
                      <Link
                        href={`/attempts/${attempt.id}/result`}
                        {...L}
                        className={cn(L.className, "btn-secondary flex-1")}
                      >
                        {t(lang, "today.reviewResult")}
                      </Link>
                      <Link
                        href="/dashboard"
                        {...L}
                        className={cn(L.className, "btn-ghost")}
                      >
                        {t(lang, "today.dashboard")}
                      </Link>
                    </div>
                  ) : attempt?.status === "IN_PROGRESS" ? (
                    <Link
                      href={`/attempts/${attempt.id}`}
                      {...L}
                      className={cn(L.className, "btn-primary w-full")}
                    >
                      {t(lang, "mocks.resumeTest")}
                    </Link>
                  ) : user ? (
                    <StartTestButton testId={test.id} lang={lang} />
                  ) : (
                    <Link
                      href={`/login?next=/today`}
                      {...L}
                      className={cn(L.className, "btn-primary w-full")}
                    >
                      {t(lang, "today.loginToStart")}
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {user ? (
        <p
          {...L}
          className={cn(L.className, "mt-8 text-center text-xs text-ink-400")}
        >
          {t(lang, "today.footnote")}
        </p>
      ) : null}
    </div>
  );
}
