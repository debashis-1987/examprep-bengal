import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getAttemptFull } from "@/lib/queries";
import { getLang } from "@/lib/lang";
import { pickText } from "@/lib/i18n";
import { t } from "@/lib/ui-strings";
import { TestRunner } from "@/components/test-runner";

export function generateMetadata() {
  const lang = getLang();
  return {
    title: t(lang, "meta.attempt.title"),
    description: t(lang, "meta.attempt.description"),
    robots: { index: false, follow: false },
  };
}

export default async function AttemptPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const lang = getLang();
  const attempt = await getAttemptFull(params.id, user.id);
  if (!attempt) notFound();
  if (attempt.status === "SUBMITTED") redirect(`/attempts/${params.id}/result`);

  const questions = attempt.test.questions.map((tq) => {
    const text = pickText(tq.question, lang);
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
