import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/auth";
import { TestForm } from "@/components/admin/test-form";
import {
  deleteTestAction,
  toggleTestPublishAction,
} from "@/app/actions/admin";
import { Badge } from "@/components/ui";
import { pickText } from "@/lib/i18n";

export const metadata = { title: "Admin · Tests" };

export default async function AdminTestsPage() {
  await requireAdminPage();
  const [exams, questions, tests] = await Promise.all([
    prisma.exam.findMany({
      orderBy: { createdAt: "asc" },
      include: { stages: { orderBy: { name: "asc" } } },
    }),
    prisma.question.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        exam: { select: { id: true, shortName: true } },
        subject: { select: { name: true } },
        texts: true,
      },
    }),
    prisma.test.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        exam: { select: { shortName: true, slug: true } },
        _count: { select: { questions: true } },
      },
    }),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Mock tests</h1>
      <p className="mt-1 text-sm text-ink-500">Assemble questions from the bank into timed tests.</p>

      <div className="mt-6">
        <TestForm
          exams={exams.map((e) => ({
            id: e.id,
            shortName: e.shortName,
            stages: e.stages.map((s) => ({
              id: s.id,
              name: s.name,
              durationMinutes: s.durationMinutes,
              negativeMarking: s.negativeMarking,
              totalQuestions: s.totalQuestions,
            })),
          }))}
          questions={questions.map((q) => ({
            id: q.id,
            body: pickText(q, "en")?.stem ?? "",
            examId: q.exam.id,
            examName: q.exam.shortName,
            subject: q.subject?.name ?? "General",
          }))}
        />
      </div>

      <h2 className="mb-3 mt-9 text-sm font-bold uppercase tracking-wide text-ink-400">
        Existing tests
      </h2>
      <div className="card divide-y divide-ink-100 overflow-hidden">
        {tests.map((t) => (
          <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-bold text-ink-900">{t.title}</p>
                <Badge tone={t.published ? "emerald" : "ink"}>
                  {t.published ? "Published" : "Draft"}
                </Badge>
              </div>
              <p className="mt-0.5 text-xs text-ink-400">
                {t.exam.shortName} · {t._count.questions} questions · {t.durationMinutes} min
              </p>
            </div>
            <div className="flex items-center gap-2">
              <form action={toggleTestPublishAction}>
                <input type="hidden" name="id" value={t.id} />
                <button type="submit" className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-600 hover:bg-ink-100">
                  {t.published ? "Unpublish" : "Publish"}
                </button>
              </form>
              <form action={deleteTestAction}>
                <input type="hidden" name="id" value={t.id} />
                <button type="submit" className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50">
                  Delete
                </button>
              </form>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
