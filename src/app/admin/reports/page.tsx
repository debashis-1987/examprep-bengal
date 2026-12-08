import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/auth";
import { Badge } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { hideReportedQuestionAction, dismissReportsAction } from "@/app/actions/admin";

export const metadata = { title: "Admin · Reports" };

const REASON_LABELS: Record<string, string> = {
  WRONG_ANSWER: "wrong key",
  AMBIGUOUS: "ambiguous",
  TYPO: "typo",
  OUT_OF_SYLLABUS: "out of syllabus",
  OTHER: "other",
};

export const dynamic = "force-dynamic";

/** Candidate reports, grouped per question. Three distinct reporters already auto-hide a question. */
export default async function AdminReportsPage() {
  await requireAdminPage();

  const groups = await prisma.questionReport.groupBy({
    by: ["questionId"],
    where: { status: "OPEN" },
    _count: { _all: true },
    orderBy: { _count: { questionId: "desc" } },
    take: 50,
  });

  const ids = groups.map((g) => g.questionId);
  const [questions, reasons] = await Promise.all([
    prisma.question.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        isActive: true,
        exam: { select: { shortName: true } },
        texts: { where: { lang: "en" }, select: { stem: true } },
      },
    }),
    prisma.questionReport.findMany({
      where: { questionId: { in: ids }, status: "OPEN" },
      select: { questionId: true, reason: true, reporterKey: true, createdAt: true },
    }),
  ]);

  const byId = new Map(questions.map((q) => [q.id, q]));
  const byQuestion = new Map<string, { reasons: Record<string, number>; reporters: Set<string>; latest: Date }>();
  for (const r of reasons) {
    const entry = byQuestion.get(r.questionId) ?? { reasons: {}, reporters: new Set<string>(), latest: r.createdAt };
    entry.reasons[r.reason] = (entry.reasons[r.reason] ?? 0) + 1;
    entry.reporters.add(r.reporterKey);
    if (r.createdAt > entry.latest) entry.latest = r.createdAt;
    byQuestion.set(r.questionId, entry);
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Question reports</h1>
        <p className="mt-1 text-sm text-ink-500">
          Grouped per question. A question hides itself once three distinct reporters flag it; these are the rest.
        </p>
      </header>

      {groups.length === 0 ? (
        <p className="rounded-xl bg-white p-5 text-sm text-ink-500 ring-1 ring-ink-200">
          No open reports. That is the good state.
        </p>
      ) : (
        <div className="space-y-3">
          {groups.map((g) => {
            const q = byId.get(g.questionId);
            const meta = byQuestion.get(g.questionId);
            const reasonList = Object.entries(meta?.reasons ?? {})
              .map(([code, n]) => `${REASON_LABELS[code] ?? code} ×${n}`)
              .join(" · ");
            return (
              <article key={g.questionId} className="rounded-xl bg-white p-4 ring-1 ring-ink-200">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={q?.isActive ? "ink" : "rose"}>{q?.isActive ? "live" : "hidden"}</Badge>
                  <Badge tone="brand">{q?.exam.shortName ?? "—"}</Badge>
                  <span className="text-xs text-ink-500">
                    {g._count._all} report(s) · {meta?.reporters.size ?? 0} distinct reporter(s) · latest{" "}
                    {meta ? formatDate(meta.latest) : "—"}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-ink-800">{q?.texts[0]?.stem ?? "(question missing)"}</p>
                <p className="mt-1 text-xs text-ink-400">{reasonList}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {q?.isActive ? (
                    <form action={hideReportedQuestionAction}>
                      <input type="hidden" name="questionId" value={g.questionId} />
                      <button type="submit" className="rounded-md bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700">
                        Hide question
                      </button>
                    </form>
                  ) : null}
                  <form action={dismissReportsAction}>
                    <input type="hidden" name="questionId" value={g.questionId} />
                    <button type="submit" className="rounded-md px-3 py-1.5 text-xs font-semibold text-ink-600 ring-1 ring-ink-200 hover:bg-ink-50">
                      Dismiss reports
                    </button>
                  </form>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
