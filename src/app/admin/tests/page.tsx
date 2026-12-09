import Link from "next/link";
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

const PICKER_PER_EXAM = 150; // bounded, but sampled per exam so no exam is starved
const PICKER_SEARCH_LIMIT = 300;

// Postgres `contains` is case-sensitive; SQLite has no `mode` option, so it is only added there.
const searchMode = process.env.DATABASE_PROVIDER === "postgresql" ? ({ mode: "insensitive" } as const) : {};

export default async function AdminTestsPage({
  searchParams,
}: {
  searchParams: { exam?: string; q?: string };
}) {
  await requireAdminPage();
  const q = (searchParams.q ?? "").trim();
  const examFilter = searchParams.exam ?? "";

  const [exams, tests, testTotal] = await Promise.all([
    prisma.exam.findMany({
      orderBy: { createdAt: "asc" },
      take: 100,
      select: {
        id: true,
        shortName: true,
        stages: {
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            durationMinutes: true,
            negativeMarking: true,
            totalQuestions: true,
          },
        },
      },
    }),
    prisma.test.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        title: true,
        published: true,
        durationMinutes: true,
        exam: { select: { shortName: true, slug: true } },
        _count: { select: { questions: true } },
      },
    }),
    prisma.test.count(),
  ]);

  // The picker used to fetch 500 rows globally and filter in the browser: ~89% of WBSSC/NTPC
  // questions were invisible and the two hidden exams could not be built into a mock at all.
  // Now search runs on the server, and the unfiltered view is a per-exam sample instead of a
  // global newest-500.
  const questionSelect = {
    id: true,
    exam: { select: { id: true, shortName: true } },
    subject: { select: { name: true } },
    texts: {
      select: {
        lang: true,
        stem: true,
        optionA: true,
        optionB: true,
        optionC: true,
        optionD: true,
        explanation: true,
      },
    },
  } as const;

  const searching = Boolean(q || examFilter);
  const questions = searching
    ? await prisma.question.findMany({
        where: {
          isActive: true,
          ...(examFilter ? { examId: examFilter } : {}),
          ...(q ? { texts: { some: { stem: { contains: q, ...searchMode } } } } : {}),
        },
        orderBy: { createdAt: "desc" },
        take: PICKER_SEARCH_LIMIT,
        select: questionSelect,
      })
    : (
        await Promise.all(
          exams.map((e) =>
            prisma.question.findMany({
              where: { isActive: true, examId: e.id },
              orderBy: { createdAt: "desc" },
              take: PICKER_PER_EXAM,
              select: questionSelect,
            })
          )
        )
      ).flat();

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Mock tests</h1>
      <p className="mt-1 text-sm text-ink-500">Assemble questions from the bank into timed tests.</p>

      <form method="get" className="mt-6 flex flex-wrap items-end gap-3">
        <div className="min-w-[220px] flex-1">
          <label htmlFor="q" className="label">
            Search question text
          </label>
          <input id="q" name="q" defaultValue={q} className="input" placeholder="e.g. fundamental rights" />
        </div>
        <div>
          <label htmlFor="exam" className="label">
            Exam
          </label>
          <select id="exam" name="exam" defaultValue={examFilter} className="input">
            <option value="">All exams</option>
            {exams.map((e) => (
              <option key={e.id} value={e.id}>
                {e.shortName}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-primary">
          Search
        </button>
        <p className="w-full text-xs text-ink-400">
          {searching
            ? `${questions.length} match(es), newest first (max ${PICKER_SEARCH_LIMIT}).`
            : `Showing up to ${PICKER_PER_EXAM} newest questions per exam (${questions.length} in total) — use search for anything else.`}
        </p>
      </form>

      <div className="mt-4">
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
        Existing tests ({testTotal})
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
              <Link
                href={`/admin/tests/${t.id}/edit`}
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-600 hover:bg-ink-100"
              >
                Edit
              </Link>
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
