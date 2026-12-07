import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getAttemptFull } from "@/lib/queries";
import { prisma } from "@/lib/prisma";
import { getLang } from "@/lib/lang";
import { pickText } from "@/lib/i18n";
import { percent } from "@/lib/utils";
import { Badge, ProgressBar } from "@/components/ui";
import { BookmarkButton } from "@/components/bookmark-button";

export const metadata = { title: "Test result" };

export default async function ResultPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const lang = getLang();
  const attempt = await getAttemptFull(params.id, user.id);
  if (!attempt) notFound();
  if (attempt.status !== "SUBMITTED") redirect(`/attempts/${params.id}`);

  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));
  const questionIds = attempt.test.questions.map((tq) => tq.question.id);
  const bookmarks = await prisma.bookmark.findMany({
    where: { userId: user.id, questionId: { in: questionIds } },
    select: { questionId: true },
    take: questionIds.length,
  });
  const bookmarkedIds = new Set(bookmarks.map((b) => b.questionId));
  const pct = attempt.maxScore ? Math.round((attempt.score / attempt.maxScore) * 100) : 0;
  const attempted = attempt.correct + attempt.wrong;
  const accuracy = attempted ? Math.round((attempt.correct / attempted) * 100) : 0;

  return (
    <div className="container-page py-10">
      <nav className="mb-6 flex items-center gap-1.5 text-sm text-ink-400">
        <Link href="/dashboard" className="hover:text-ink-700">Dashboard</Link>
        <span>/</span>
        <span className="font-medium text-ink-600">Result</span>
      </nav>

      <div className="card overflow-hidden">
        <div className="grid gap-6 p-7 sm:grid-cols-[auto_1fr] sm:items-center sm:p-9">
          <div className="relative grid h-28 w-28 place-items-center">
            <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="#eceef2" strokeWidth="9" />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke={pct >= 60 ? "#10b981" : pct >= 35 ? "#f59e0b" : "#f43f5e"}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={`${(pct / 100) * 264} 264`}
              />
            </svg>
            <div className="text-center">
              <p className="text-2xl font-extrabold text-ink-900">{pct}%</p>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">score</p>
            </div>
          </div>
          <div>
            <Badge tone={pct >= 60 ? "emerald" : pct >= 35 ? "amber" : "rose"}>
              {pct >= 60 ? "Strong performance" : pct >= 35 ? "Keep pushing" : "Needs practice"}
            </Badge>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-ink-900">
              {attempt.test.title}
            </h1>
            <p className="mt-1 text-sm text-ink-500">
              {attempt.test.exam.shortName} · {attempt.test.questions.length} questions ·{" "}
              {attempt.test.durationMinutes} min
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={`/exams/${attempt.test.exam.slug}`} className="btn-secondary">
                Retake / other mocks
              </Link>
              <Link href="/dashboard" className="btn-ghost">
                Back to dashboard
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px border-t border-ink-100 bg-ink-100 sm:grid-cols-4">
          <Metric label="Score" value={`${attempt.score} / ${attempt.maxScore}`} />
          <Metric label="Correct" value={attempt.correct} tone="text-emerald-600" />
          <Metric label="Wrong" value={attempt.wrong} tone="text-rose-600" />
          <Metric label="Unattempted" value={attempt.unattempted} tone="text-ink-500" />
        </div>

        <div className="border-t border-ink-100 p-6">
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className="font-medium text-ink-600">Accuracy (of attempted)</span>
            <span className="font-bold text-ink-900">{accuracy}%</span>
          </div>
          <ProgressBar value={accuracy} tone={accuracy >= 60 ? "emerald" : accuracy >= 35 ? "amber" : "rose"} />
          <p className="mt-2 text-xs text-ink-400">
            You attempted {attempted} of {attempt.test.questions.length} questions
            ({percent(attempted, attempt.test.questions.length)}%).
          </p>
        </div>
      </div>

      <h2 className="mb-4 mt-10 text-xl font-extrabold tracking-tight text-ink-900">
        Answer review
      </h2>

      <div className="space-y-4">
        {attempt.test.questions.map((tq, i) => {
          const q = tq.question;
          const text = pickText(q, lang);
          const ans = answerMap.get(q.id);
          const selected = ans?.selectedOption ?? null;
          const isCorrect = selected === q.correctOption;
          const status = !selected ? "skipped" : isCorrect ? "correct" : "wrong";
          const options = [
            { key: "A", text: text?.optionA ?? "" },
            { key: "B", text: text?.optionB ?? "" },
            { key: "C", text: text?.optionC ?? "" },
            { key: "D", text: text?.optionD ?? "" },
          ];

          return (
            <div key={q.id} className="card p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold leading-relaxed text-ink-900">
                  <span className="mr-2 inline-grid h-6 w-6 place-items-center rounded-md bg-ink-100 text-xs font-bold text-ink-500">
                    {i + 1}
                  </span>
                  <span lang={(text?.lang ?? lang) as "en" | "bn"} className={(text?.lang ?? lang) === "bn" ? "bn" : undefined}>
                    {text?.stem}
                  </span>
                </p>
                <Badge tone={status === "correct" ? "emerald" : status === "wrong" ? "rose" : "ink"}>
                  {status === "correct" ? "Correct" : status === "wrong" ? "Wrong" : "Skipped"}
                </Badge>
              </div>
              <div className="-ml-1 mt-1">
                <BookmarkButton
                  questionId={q.id}
                  initial={bookmarkedIds.has(q.id)}
                />
              </div>

              {q.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={q.imageUrl}
                  alt="Question figure"
                  className="mt-4 max-h-72 w-auto max-w-full rounded-xl border border-ink-200 bg-white object-contain"
                />
              ) : null}

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {options.map((o) => {
                  const isAnswer = o.key === q.correctOption;
                  const isSelected = o.key === selected;
                  let cls = "border-ink-200 text-ink-600";
                  if (isAnswer) cls = "border-emerald-300 bg-emerald-50 text-emerald-900";
                  else if (isSelected) cls = "border-rose-300 bg-rose-50 text-rose-900";
                  return (
                    <div key={o.key} className={"flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm " + cls}>
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-current/30 text-xs font-bold">
                        {o.key}
                      </span>
                      <span lang={(text?.lang ?? lang) as "en" | "bn"} className={(text?.lang ?? lang) === "bn" ? "bn flex-1" : "flex-1"}>
                        {o.text}
                      </span>
                      {isAnswer ? <span className="text-[11px] font-bold">✓ correct</span> : null}
                      {isSelected && !isAnswer ? <span className="text-[11px] font-bold">your pick</span> : null}
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 rounded-xl bg-ink-50 px-4 py-3 text-sm leading-relaxed text-ink-600">
                <span className="font-semibold text-ink-800">Explanation: </span>
                <span lang={(text?.lang ?? lang) as "en" | "bn"} className={(text?.lang ?? lang) === "bn" ? "bn" : undefined}>
                  {text?.explanation}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Metric({ label, value, tone }: { label: string; value: React.ReactNode; tone?: string }) {
  return (
    <div className="bg-white px-5 py-5">
      <p className="text-xs font-medium uppercase tracking-wide text-ink-400">{label}</p>
      <p className={"mt-1 text-xl font-extrabold " + (tone ?? "text-ink-900")}>{value}</p>
    </div>
  );
}
