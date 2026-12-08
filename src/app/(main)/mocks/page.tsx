import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getWeeklyMocks } from "@/lib/engagement-queries";
import { Badge, EmptyState, SectionHeading } from "@/components/ui";
import { StartTestButton } from "@/components/start-test-button";
import { Countdown } from "@/components/countdown";
import { formatDateTime } from "@/lib/utils";
import { getLang } from "@/lib/lang";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Weekly mocks",
  description: "An auto-built weekly mock for every exam, following the real exam pattern.",
};

export default async function MocksPage() {
  const user = await getCurrentUser();
  const lang = getLang();
  const { cards, past } = await getWeeklyMocks(user?.id ?? null);

  return (
    <div className="container-page py-10">
      <SectionHeading
        eyebrow="Auto-built each week"
        title="Weekly mocks"
        description="One full-length mock per exam per week, assembled to the real paper pattern — section counts, difficulty mix, duration and negative marking."
      />

      {cards.length === 0 ? (
        <div className="mt-9">
          <EmptyState
            title="No weekly mocks yet"
            description="Weekly mocks are generated at the start of each week. Browse exams to practise in the meantime."
            action={<Link href="/exams" className="btn-primary">Browse exams</Link>}
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {cards.map((card) => (
            <div key={card.exam.id} className="card flex flex-col p-6">
              <div className="flex items-center justify-between">
                <Badge tone="brand">{card.exam.shortName}</Badge>
                <Badge tone={card.isCurrent ? "emerald" : "ink"}>
                  {card.isCurrent ? `Week ${card.isoWeek}` : "Not yet built"}
                </Badge>
              </div>
              <h3 className="mt-3 text-lg font-extrabold tracking-tight text-ink-900">
                {card.exam.name}
              </h3>
              <p className="mt-1 text-sm text-ink-500">
                {card.stageName ? `${card.stageName} pattern` : "Weekly pattern"}
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {card.sections.map((s) => (
                  <span key={s.name} className="chip bg-ink-50 text-ink-600">
                    {s.name} · {s.questions}
                  </span>
                ))}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-ink-100 pt-4 text-center">
                <div>
                  <p className="text-base font-extrabold text-ink-900">{card.totalQuestions}</p>
                  <p className="text-[11px] text-ink-400">Questions</p>
                </div>
                <div>
                  <p className="text-base font-extrabold text-ink-900">{card.durationMinutes}</p>
                  <p className="text-[11px] text-ink-400">Minutes</p>
                </div>
                <div>
                  <p
                    className={
                      card.negativeMarking > 0
                        ? "text-base font-extrabold text-rose-600"
                        : "text-base font-extrabold text-emerald-600"
                    }
                  >
                    {card.negativeMarking > 0 ? `−${card.negativeMarking}` : "None"}
                  </p>
                  <p className="text-[11px] text-ink-400">Negative</p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs font-medium text-ink-500">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="shrink-0">
                  <path d="M12 8v4l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
                {card.isCurrent ? (
                  <span>
                    Closes in <Countdown targetIso={card.closesAt} />
                  </span>
                ) : (
                  <span>Next weekly mock builds at the start of the week</span>
                )}
              </div>

              <div className="mt-4">
                {card.testId ? (
                  card.attempt?.status === "SUBMITTED" ? (
                    <Link href={`/attempts/${card.attempt.id}/result`} className="btn-secondary w-full">
                      Review result
                    </Link>
                  ) : user ? (
                    <StartTestButton testId={card.testId} lang={lang} />
                  ) : (
                    <Link href="/login?next=/mocks" className="btn-primary w-full">
                      Log in to start
                    </Link>
                  )
                ) : (
                  <Link href={`/exams/${card.exam.slug}`} className="btn-secondary w-full">
                    Practise this exam
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <section className="mt-12">
        <h2 className="mb-4 text-xl font-extrabold tracking-tight text-ink-900">Past weekly results</h2>
        {past.length === 0 ? (
          <p className="text-sm text-ink-500">
            {user
              ? "Submit a weekly mock and your results will appear here."
              : "Log in to see your past weekly mock results."}
          </p>
        ) : (
          <div className="card divide-y divide-ink-100 overflow-hidden">
            {past.map((p) => (
              <Link
                key={p.attemptId}
                href={`/attempts/${p.attemptId}/result`}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition hover:bg-ink-50/60"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink-900">{p.title}</p>
                  <p className="mt-0.5 text-xs text-ink-400">
                    {p.examShortName}
                    {p.isoWeek ? ` · ISO week ${p.isoWeek}` : ""}
                    {p.submittedAt ? ` · ${formatDateTime(p.submittedAt)}` : ""}
                  </p>
                </div>
                <span className="text-sm font-semibold text-ink-700">
                  {p.score}/{p.maxScore}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
