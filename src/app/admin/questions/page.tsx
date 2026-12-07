import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/auth";
import { QuestionForm } from "@/components/admin/question-form";
import { deleteQuestionAction } from "@/app/actions/admin";
import { Badge } from "@/components/ui";
import { pickText } from "@/lib/i18n";
import Link from "next/link";

export const metadata = { title: "Admin · Questions" };

export default async function AdminQuestionsPage() {
  await requireAdminPage();
  const [exams, questions] = await Promise.all([
    prisma.exam.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        subjects: { orderBy: { name: "asc" } },
        topics: { orderBy: [{ path: "asc" }] },
      },
    }),
    prisma.question.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        exam: { select: { shortName: true } },
        subject: { select: { name: true } },
        topic: { select: { nameEn: true } },
        texts: true,
      },
    }),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Question bank</h1>
      <p className="mt-1 text-sm text-ink-500">Add new questions and review the latest entries.</p>

      <div className="mt-6">
        <QuestionForm exams={exams} />
      </div>

      <h2 className="mb-3 mt-9 text-sm font-bold uppercase tracking-wide text-ink-400">
        Latest {questions.length} questions
      </h2>
      <div className="space-y-3">
        {questions.map((q) => {
          const en = pickText(q, "en");
          return (
          <div key={q.id} className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold leading-relaxed text-ink-900">{en?.stem}</p>
              <div className="flex shrink-0 items-center gap-2">
                <Badge tone="brand">{q.exam.shortName}</Badge>
                <Link
                  href={`/admin/questions/${q.id}/edit`}
                  className="rounded-lg px-2 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-50"
                >
                  Edit
                </Link>
                <form action={deleteQuestionAction}>
                  <input type="hidden" name="id" value={q.id} />
                  <button
                    type="submit"
                    className="rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    Delete
                  </button>
                </form>
              </div>
            </div>
            <p className="mt-1 text-xs text-ink-400">
              {q.subject?.name ?? "General"}
              {q.topic ? ` · ${q.topic.nameEn}` : ""} · Answer {q.correctOption} · {q.difficulty}
              {q.texts.some((t) => t.lang === "bn") ? " · +বাংলা" : ""}
            </p>
          </div>
          );
        })}
      </div>
    </div>
  );
}
