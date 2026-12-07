"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import type { SaveRejection } from "@/lib/attempt-rules";
import { saveAnswerToAttempt, submitAttempt } from "@/lib/test-service";

export type SaveAnswerResult =
  | { ok: true }
  | { ok: false; reason: SaveRejection };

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
}): Promise<SaveAnswerResult> {
  const user = await requireUser();
  // Ownership, server-side deadline (with grace), question membership and
  // option validity are all enforced inside saveAnswerToAttempt.
  return saveAnswerToAttempt({ userId: user.id, ...input });
}

export async function submitAttemptAction(attemptId: string) {
  const user = await requireUser();
  const attempt = await prisma.testAttempt.findUnique({
    where: { id: attemptId },
    select: { userId: true, status: true },
  });

  if (!attempt || attempt.userId !== user.id) redirect("/dashboard");
  if (attempt.status === "SUBMITTED") redirect(`/attempts/${attemptId}/result`);

  // Grades whatever is stored (late answers were never written) and finalises
  // idempotently in a transaction, so a double submit cannot double-score.
  await submitAttempt(attemptId, user.id);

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
