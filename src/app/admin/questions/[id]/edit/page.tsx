import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/auth";
import { QuestionEditForm } from "@/components/admin/question-edit-form";
import { pickText } from "@/lib/i18n";

export const metadata = { title: "Admin · Edit question" };

export default async function EditQuestionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdminPage();

  const [exams, question] = await Promise.all([
    prisma.exam.findMany({
      orderBy: { createdAt: "asc" },
      take: 100,
      select: {
        id: true,
        shortName: true,
        subjects: { orderBy: { name: "asc" }, select: { id: true, name: true } },
        topics: { orderBy: { path: "asc" }, take: 300, select: { id: true, nameEn: true, path: true } },
      },
    }),
    prisma.question.findUnique({
      where: { id: id },
      include: {
        texts: true,
      },
    }),
  ]);

  if (!question) notFound();

  const en = pickText(question, "en");
  const bn = question.texts.find((t) => t.lang === "bn");
  if (!en) notFound();

  const toBlock = (t: {
    stem: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    explanation: string;
  }) => ({
    stem: t.stem,
    optionA: t.optionA,
    optionB: t.optionB,
    optionC: t.optionC,
    optionD: t.optionD,
    explanation: t.explanation,
  });

  return (
    <div>
      <nav className="mb-4 flex items-center gap-1.5 text-sm text-ink-400">
        <Link href="/admin/questions" className="hover:text-ink-700">Questions</Link>
        <span>/</span>
        <span className="font-medium text-ink-600">Edit</span>
      </nav>
      <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Edit question</h1>
      <p className="mt-1 text-sm text-ink-500">
        Update content or add a Bengali translation. A Bengali row is only saved when all six fields are filled.
      </p>

      <div className="mt-6">
        <QuestionEditForm
          exams={exams}
          question={{
            id: question.id,
            examId: question.examId,
            subjectId: question.subjectId,
            topicId: question.topicId,
            correctOption: question.correctOption as "A" | "B" | "C" | "D",
            difficulty: question.difficulty as "EASY" | "MEDIUM" | "HARD",
            imageUrl: question.imageUrl,
            en: toBlock(en),
            bn: bn ? toBlock(bn) : null,
          }}
        />
      </div>
    </div>
  );
}
