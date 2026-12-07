import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getAttemptFull } from "@/lib/queries";
import { TestRunner } from "@/components/test-runner";

export const metadata = { title: "Mock test" };

export default async function AttemptPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const attempt = await getAttemptFull(params.id, user.id);
  if (!attempt) notFound();
  if (attempt.status === "SUBMITTED") redirect(`/attempts/${params.id}/result`);

  const questions = attempt.test.questions.map((tq) => ({
    id: tq.question.id,
    body: tq.question.body,
    options: {
      A: tq.question.optionA,
      B: tq.question.optionB,
      C: tq.question.optionC,
      D: tq.question.optionD,
    },
    subject: tq.question.subject?.name ?? "General",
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
    />
  );
}
