import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/auth";
import { formatDateTime } from "@/lib/utils";
import { Stat } from "@/components/ui";

export const metadata = { title: "Admin" };

export default async function AdminOverviewPage() {
  await requireAdminPage();
  const [examCount, questionCount, testCount, noteCount, userCount, attemptCount, importBatches] =
    await Promise.all([
      prisma.exam.count(),
      prisma.question.count(),
      prisma.test.count(),
      prisma.note.count({ where: { kind: "NOTE" } }),
      prisma.user.count(),
      prisma.testAttempt.count(),
      prisma.importBatch.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    ]);

  const exams = await prisma.exam.findMany({
    select: {
      id: true,
      slug: true,
      shortName: true,
      name: true,
      _count: { select: { questions: true, tests: true, notes: true } },
    },
    take: 100,
    orderBy: { createdAt: "asc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Admin overview</h1>
      <p className="mt-1 text-sm text-ink-500">Manage the question bank, mock tests and study notes.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Stat label="Exams" value={examCount} />
        <Stat label="Questions" value={questionCount} />
        <Stat label="Mock tests" value={testCount} />
        <Stat label="Study notes" value={noteCount} />
        <Stat label="Users" value={userCount} />
        <Stat label="Attempts" value={attemptCount} />
      </div>

      <div className="mt-8">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-ink-400">
          By exam track
        </h2>
        <div className="card divide-y divide-ink-100 overflow-hidden">
          {exams.map((exam) => (
            <div key={exam.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div>
                <p className="text-sm font-bold text-ink-900">{exam.shortName}</p>
                <p className="text-xs text-ink-400">{exam.name}</p>
              </div>
              <div className="flex items-center gap-5 text-xs font-medium text-ink-500">
                <span>{exam._count.questions} questions</span>
                <span>{exam._count.tests} tests</span>
                <span>{exam._count.notes} notes</span>
                <Link href={`/exams/${exam.slug}`} className="font-semibold text-brand-600 hover:text-brand-700">
                  View →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-ink-400">
          Import journal
        </h2>
        <div className="card divide-y divide-ink-100 overflow-hidden">
          {importBatches.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-ink-400">
              No imports yet. Questions sent to <code>POST /api/admin/import</code> appear here.
            </p>
          ) : (
            importBatches.map((batch) => (
              <div key={batch.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <p className="text-sm font-bold text-ink-900">
                    {batch.inserted} inserted · {batch.skipped} skipped
                  </p>
                  <p className="text-xs text-ink-400">
                    {batch.total} sent · token “{batch.tokenLabel}”
                  </p>
                </div>
                <span className="text-xs font-medium text-ink-500">
                  {formatDateTime(batch.createdAt)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Link href="/admin/questions" className="card p-5 transition hover:shadow-lift">
          <p className="text-sm font-bold text-ink-900">Add questions</p>
          <p className="mt-1 text-sm text-ink-500">Grow the question bank per exam and subject.</p>
        </Link>
        <Link href="/admin/tests" className="card p-5 transition hover:shadow-lift">
          <p className="text-sm font-bold text-ink-900">Build a mock test</p>
          <p className="mt-1 text-sm text-ink-500">Assemble questions into a timed test.</p>
        </Link>
        <Link href="/admin/notes" className="card p-5 transition hover:shadow-lift">
          <p className="text-sm font-bold text-ink-900">Publish notes</p>
          <p className="mt-1 text-sm text-ink-500">Share revision material with students.</p>
        </Link>
      </div>
    </div>
  );
}
