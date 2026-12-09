import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getAttemptFull } from "@/lib/queries";
import { getLang } from "@/lib/lang";
import { pickText } from "@/lib/i18n";
import { t } from "@/lib/ui-strings";
import { TestRunner } from "@/components/test-runner";

export async function generateMetadata() {
  const lang = await getLang();
  return {
    title: t(lang, "meta.attempt.title"),
    description: t(lang, "meta.attempt.description"),
    robots: { index: false, follow: false },
  };
}

export default async function AttemptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const lang = await getLang();
  const attempt = await getAttemptFull(id, user.id);
  if (!attempt) notFound();
  if (attempt.status === "SUBMITTED") redirect(`/attempts/${id}/result`);

  const questions = attempt.test.questions.map((tq) => {
    const text = pickText(tq.question, lang);
    const rows = tq.question.texts ?? [];
    // The other language, when a real row exists: a bilingual paper is what the RRB exam itself is,
    // so the runner can show both. A missing row must never be faked by reusing the English text.
    const otherLang = text?.lang === "bn" ? "en" : "bn";
    const other = rows.find((r) => r.lang === otherLang);
    return {
      id: tq.question.id,
      stem: text?.stem ?? "",
      imageUrl: tq.question.imageUrl,
      options: {
        A: text?.optionA ?? "",
        B: text?.optionB ?? "",
        C: text?.optionC ?? "",
        D: text?.optionD ?? "",
      },
      subject: tq.question.subject?.name ?? "General",
      textLang: (text?.lang ?? lang) as "en" | "bn",
      alt: other
        ? {
            lang: otherLang as "en" | "bn",
            stem: other.stem,
            options: { A: other.optionA, B: other.optionB, C: other.optionC, D: other.optionD },
          }
        : null,
    };
  });

  const initialAnswers = Object.fromEntries(
    attempt.answers.map((a) => [
      a.questionId,
      { selected: a.selectedOption, marked: a.markedForReview },
    ])
  );

  // The deadline follows the snapshot taken at start: editing a test must not move the clock
  // on an attempt already in flight.
  const attemptMinutes = attempt.ruleDurationMinutes ?? attempt.test.durationMinutes;
  const deadline = attempt.startedAt.getTime() + attemptMinutes * 60 * 1000;

  return (
    <TestRunner
      attemptId={attempt.id}
      title={attempt.test.title}
      examName={attempt.test.exam.shortName}
      questions={questions}
      initialAnswers={initialAnswers}
      deadline={deadline}
      marksPerQuestion={attempt.test.marksPerQuestion}
      negativeMarking={attempt.test.negativeMarking}
      lang={lang}
    />
  );
}
