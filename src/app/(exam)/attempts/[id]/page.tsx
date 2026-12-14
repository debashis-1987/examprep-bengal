import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getAttemptFull } from "@/lib/queries";
import { getLang } from "@/lib/lang";
import { TestRunner } from "@/components/test-runner";
import { t } from "@/lib/ui-strings";

export const metadata = { title: "Mock test" };

export default async function AttemptPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const lang = getLang();
  const attempt = await getAttemptFull(params.id, user.id);
  if (!attempt) notFound();
  if (attempt.status === "SUBMITTED") redirect(`/attempts/${params.id}/result`);

  // Both language rows travel with each question so the runner can switch the
  // question text mid-test without another request.
  const questions = attempt.test.questions.map((tq) => ({
    id: tq.question.id,
    imageUrl: tq.question.imageUrl,
    subject: tq.question.subject?.name ?? t(lang, "examDetail.general"),
    texts: tq.question.texts.map((text) => ({
      lang: text.lang,
      stem: text.stem,
      optionA: text.optionA,
      optionB: text.optionB,
      optionC: text.optionC,
      optionD: text.optionD,
      explanation: text.explanation,
    })),
  }));

  const initialAnswers = Object.fromEntries(
    attempt.answers.map((a) => [
      a.questionId,
      { selected: a.selectedOption, marked: a.markedForReview },
    ])
  );

  const deadline =
    attempt.startedAt.getTime() + attempt.test.durationMinutes * 60 * 1000;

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
