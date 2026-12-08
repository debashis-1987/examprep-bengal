import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { requireAdminPage } from "@/lib/auth";
import { QuestionForm } from "@/components/admin/question-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { deleteQuestionAction, restoreQuestionAction } from "@/app/actions/admin";
import { Badge } from "@/components/ui";
import { pickText } from "@/lib/i18n";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Admin · Questions" };

const PAGE_SIZE = 50;

type SearchParams = {
  q?: string;
  exam?: string;
  subject?: string;
  topic?: string;
  status?: string;
  difficulty?: string;
  page?: string;
};

export default async function AdminQuestionsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requireAdminPage();

  const q = (searchParams.q ?? "").trim();
  const examId = searchParams.exam ?? "";
  const subjectId = searchParams.subject ?? "";
  const topicId = searchParams.topic ?? "";
  const status = searchParams.status ?? "active";
  const difficulty = searchParams.difficulty ?? "";
  const page = Math.max(1, Number.parseInt(searchParams.page ?? "1", 10) || 1);

  const where: Prisma.QuestionWhereInput = {};
// Postgres `contains` is case-sensitive; SQLite has no `mode` option, so it is only added there.
const searchMode = process.env.DATABASE_PROVIDER === "postgresql" ? ({ mode: "insensitive" } as const) : {};
  if (q) where.texts = { some: { stem: { contains: q, ...searchMode } } };
  if (examId) where.examId = examId;
  if (subjectId) where.subjectId = subjectId;
  if (topicId) where.topicId = topicId;
  if (difficulty) where.difficulty = difficulty;
  if (status === "active") where.isActive = true;
  else if (status === "inactive") where.isActive = false;

  const [exams, total, questions, lastImport] = await Promise.all([
    prisma.exam.findMany({
      orderBy: { createdAt: "asc" },
      take: 100,
      select: {
        id: true,
        shortName: true,
        subjects: { orderBy: { name: "asc" }, select: { id: true, name: true } },
        topics: { orderBy: [{ path: "asc" }], take: 300, select: { id: true, nameEn: true, path: true } },
      },
    }),
    prisma.question.count({ where }),
    prisma.question.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        exam: { select: { shortName: true } },
        subject: { select: { name: true } },
        topic: { select: { nameEn: true } },
        texts: true,
      },
    }),
    prisma.importBatch.findFirst({ orderBy: { createdAt: "desc" } }),
  ]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const selectedExam = exams.find((e) => e.id === examId);

  const buildQuery = (overrides: Partial<SearchParams>) => {
    const params = new URLSearchParams();
    const merged = { q, exam: examId, subject: subjectId, topic: topicId, status, difficulty, page: String(page), ...overrides };
    for (const [key, value] of Object.entries(merged)) {
      if (value) params.set(key, value);
    }
    const s = params.toString();
    return s ? `?${s}` : "";
  };

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Question bank</h1>
      <p className="mt-1 text-sm text-ink-500">
        Search, filter and moderate questions across every exam track.
      </p>

      {lastImport ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-ink-200 bg-ink-50 px-4 py-3 text-sm">
          <span className="font-semibold text-ink-700">Last import</span>
          <span className="text-ink-600">
            {lastImport.inserted} inserted · {lastImport.skipped} skipped · {lastImport.total} sent
          </span>
          <span className="text-xs text-ink-400">{formatDateTime(lastImport.createdAt)}</span>
        </div>
      ) : null}

      <div className="mt-6">
        <QuestionForm exams={exams} />
      </div>

      <h2 className="mb-3 mt-9 text-sm font-bold uppercase tracking-wide text-ink-400">
        Question bank ({total})
      </h2>

      <form method="get" className="card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <label className="label" htmlFor="q">Search stem</label>
          <input id="q" name="q" defaultValue={q} className="input" placeholder="Search question text…" />
        </div>
        <div>
          <label className="label" htmlFor="exam">Exam</label>
          <select id="exam" name="exam" defaultValue={examId} className="input">
            <option value="">All exams</option>
            {exams.map((e) => (
              <option key={e.id} value={e.id}>{e.shortName}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="subject">Subject</label>
          <select id="subject" name="subject" defaultValue={subjectId} className="input">
            <option value="">All subjects</option>
            {selectedExam?.subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="topic">Topic</label>
          <select id="topic" name="topic" defaultValue={topicId} className="input">
            <option value="">All topics</option>
            {selectedExam?.topics.map((t) => (
              <option key={t.id} value={t.id}>{t.nameEn}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={status} className="input">
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="all">All</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="difficulty">Difficulty</label>
          <select id="difficulty" name="difficulty" defaultValue={difficulty} className="input">
            <option value="">All</option>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>
        </div>
        <div className="flex items-end gap-2">
          <button type="submit" className="btn-primary">Apply</button>
          <Link href="/admin/questions" className="btn-secondary">Reset</Link>
        </div>
      </form>

      <div className="space-y-3">
        {questions.length === 0 ? (
          <p className="card px-5 py-10 text-center text-sm text-ink-400">
            No questions match these filters.
          </p>
        ) : null}
        {questions.map((qi) => {
          const en = pickText(qi, "en");
          return (
            <div key={qi.id} className={"card p-4" + (qi.isActive ? "" : " opacity-60")}>
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold leading-relaxed text-ink-900">{en?.stem}</p>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge tone="brand">{qi.exam.shortName}</Badge>
                  {qi.isActive ? null : <Badge tone="rose">Inactive</Badge>}
                  <Link
                    href={`/admin/questions/${qi.id}/edit`}
                    className="rounded-lg px-2 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-50"
                  >
                    Edit
                  </Link>
                  {qi.isActive ? (
                    <form action={deleteQuestionAction}>
                      <input type="hidden" name="id" value={qi.id} />
                      <ConfirmButton
                        message="Delete this question? If it has been used in a test it will be deactivated instead, so past results stay intact."
                        className="rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        Delete
                      </ConfirmButton>
                    </form>
                  ) : (
                    <form action={restoreQuestionAction}>
                      <input type="hidden" name="id" value={qi.id} />
                      <button
                        type="submit"
                        className="rounded-lg px-2 py-1 text-xs font-semibold text-emerald-600 hover:bg-emerald-50"
                      >
                        Restore
                      </button>
                    </form>
                  )}
                </div>
              </div>
              <p className="mt-1 text-xs text-ink-400">
                {qi.subject?.name ?? "General"}
                {qi.topic ? ` · ${qi.topic.nameEn}` : ""} · Answer {qi.correctOption} · {qi.difficulty}
                {qi.texts.some((t) => t.lang === "bn") ? " · +বাংলা" : ""}
              </p>
            </div>
          );
        })}
      </div>

      {pageCount > 1 ? (
        <nav className="mt-5 flex items-center justify-between text-sm">
          <span className="text-ink-400">
            Page {page} of {pageCount}
          </span>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link href={buildQuery({ page: String(page - 1) })} className="btn-secondary">
                Previous
              </Link>
            ) : null}
            {page < pageCount ? (
              <Link href={buildQuery({ page: String(page + 1) })} className="btn-secondary">
                Next
              </Link>
            ) : null}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
