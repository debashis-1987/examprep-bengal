import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getStreak } from "@/lib/engagement";
import { prisma } from "@/lib/prisma";
import { getTodayQuizzes } from "@/lib/engagement-queries";
import { Badge, EmptyState, SectionHeading } from "@/components/ui";
import { StartTestButton } from "@/components/start-test-button";

// Rendered per request: depends on the date, the session and live attempts.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Today's quiz",
  description: "A fresh 10-question daily quiz for every exam, built automatically each day.",
};

export default async function TodayPage() {
  const user = await getCurrentUser();
  const [quizzes, streak] = await Promise.all([
    getTodayQuizzes(user?.id ?? null),
    user ? getStreak(prisma, user.id) : Promise.resolve(null),
  ]);

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="container-page py-10">
      <SectionHeading
        eyebrow={today}
        title="Today's quiz"
        description="Ten questions per exam, chosen automatically and never repeated. Two minutes a day keeps the streak alive."
      />

      {streak && streak.currentDays > 0 ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50/60 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-600 text-lg font-extrabold text-white">
              {streak.currentDays}
            </span>
            <div>
              <p className="text-sm font-bold text-brand-800">
                {streak.currentDays}-day streak — don’t break it
              </p>
              <p className="text-xs text-brand-900/60">
                Personal best {streak.longestDays} day{streak.longestDays === 1 ? "" : "s"}
              </p>
            </div>
          </div>
          <Link href="/dashboard" className="text-sm font-semibold text-brand-700 hover:text-brand-800">
            View dashboard →
          </Link>
        </div>
      ) : null}

      {quizzes.length === 0 ? (
        <div className="mt-9">
          <EmptyState
            title="Today's quizzes aren't ready yet"
            description="The daily quiz is generated automatically every morning. Check back shortly, or explore the exam catalogue in the meantime."
            action={<Link href="/exams" className="btn-primary">Browse exams</Link>}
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
                  <span className="text-[11px] font-medium text-ink-400">
                    {test.questionCount} Q · {test.durationMinutes} min
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold leading-snug text-ink-900">{exam.name}</h3>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-500">
                  {solved
                    ? `You scored ${attempt.score}/${attempt.maxScore} in today's quiz.`
                    : "One tap to start. Answers are explained after you submit."}
                </p>

                {yesterdayRank ? (
                  <p className="mt-3 text-xs font-medium text-ink-500">
                    Yesterday you ranked{" "}
                    <span className="font-bold text-ink-900">#{yesterdayRank}</span> of{" "}
                    {yesterdayAttempts} on this exam.
                  </p>
                ) : null}

                <div className="mt-4">
                  {solved ? (
                    <div className="flex gap-2">
                      <Link href={`/attempts/${attempt.id}/result`} className="btn-secondary flex-1">
                        Review result
                      </Link>
                      <Link href="/dashboard" className="btn-ghost">
                        Dashboard
                      </Link>
                    </div>
                  ) : user ? (
                    <StartTestButton testId={test.id} />
                  ) : (
                    <Link href={`/login?next=/today`} className="btn-primary w-full">
                      Log in to start
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {user ? (
        <p className="mt-8 text-center text-xs text-ink-400">
          Streaks count once per day when you submit a daily quiz or a weekly mock.
          A new quiz is generated every morning.
        </p>
      ) : null}
    </div>
  );
}
