"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { scoreAttempt, type SubmittedAnswer } from "@/lib/scoring";

export async function startAttemptAction(testId: string) {
  const user = await requireUser();
  const test = await prisma.test.findUnique({
    where: { id: testId },
    include: { _count: { select: { questions: true } } },
  });
  if (!test) redirect("/exams");

  const existing = await prisma.testAttempt.findFirst({
    where: { userId: user.id, testId, status: "IN_PROGRESS" },
    orderBy: { startedAt: "desc" },
  });

  const attemptId =
    existing?.id ??
    (
      await prisma.testAttempt.create({
        data: {
          userId: user.id,
          testId,
          maxScore: test._count.questions * test.marksPerQuestion,
        },
      })
    ).id;

  redirect(`/attempts/${attemptId}`);
}

export async function saveAnswerAction(input: {
  attemptId: string;
  questionId: string;
  selectedOption: string | null;
  markedForReview: boolean;
  timeSpentSec: number;
}) {
  const user = await requireUser();
  const attempt = await prisma.testAttempt.findUnique({
    where: { id: input.attemptId },
  });
  if (!attempt || attempt.userId !== user.id || attempt.status !== "IN_PROGRESS") {
    return { ok: false };
  }

  await prisma.answer.upsert({
    where: {
      attemptId_questionId: {
        attemptId: input.attemptId,
        questionId: input.questionId,
      },
    },
    create: {
      attemptId: input.attemptId,
      questionId: input.questionId,
      selectedOption: input.selectedOption,
      markedForReview: input.markedForReview,
      timeSpentSec: input.timeSpentSec,
    },
    update: {
      selectedOption: input.selectedOption,
      markedForReview: input.markedForReview,
      timeSpentSec: input.timeSpentSec,
    },
  });

  return { ok: true };
}

export async function submitAttemptAction(attemptId: string) {
  const user = await requireUser();
  const attempt = await prisma.testAttempt.findUnique({
    where: { id: attemptId },
    include: {
      answers: true,
      test: {
        include: {
          questions: { include: { question: true }, orderBy: { order: "asc" } },
        },
      },
    },
  });

  if (!attempt || attempt.userId !== user.id) redirect("/dashboard");
  if (attempt.status === "SUBMITTED") redirect(`/attempts/${attemptId}/result`);

  const questions = attempt.test.questions.map((tq) => ({
    id: tq.question.id,
    correctOption: tq.question.correctOption,
  }));

  const submitted: SubmittedAnswer[] = attempt.answers.map((a) => ({
    questionId: a.questionId,
    selectedOption: a.selectedOption,
  }));

  const result = scoreAttempt(
    questions,
    submitted,
    attempt.test.marksPerQuestion,
    attempt.test.negativeMarking
  );

  await prisma.testAttempt.update({
    where: { id: attemptId },
    data: {
      status: "SUBMITTED",
      submittedAt: new Date(),
      score: result.score,
      maxScore: result.maxScore,
      correct: result.correct,
      wrong: result.wrong,
      unattempted: result.unattempted,
    },
  });

  redirect(`/attempts/${attemptId}/result`);
}

export async function toggleBookmarkAction(questionId: string) {
  const user = await requireUser();
  const existing = await prisma.bookmark.findUnique({
    where: { userId_questionId: { userId: user.id, questionId } },
  });

  if (existing) {
    await prisma.bookmark.delete({ where: { id: existing.id } });
    revalidatePath("/bookmarks");
    return { bookmarked: false };
  }

  await prisma.bookmark.create({ data: { userId: user.id, questionId } });
  revalidatePath("/bookmarks");
  return { bookmarked: true };
}
