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

  // A double-click on Start used to send two requests that both saw "no attempt" and both created
  // one. Find-or-create now runs in a single transaction; the partial unique index
  // (TestAttempt_userId_testId_open_key) is what actually makes it impossible at the DB level.
  const existing = await prisma.testAttempt.findFirst({
    where: { userId: user.id, testId, status: "IN_PROGRESS" },
    orderBy: { startedAt: "desc" },
  });

  // Snapshot the rule at the moment the attempt starts, so a later edit to the test cannot
  // rewrite how this attempt was graded. An attempt started before the snapshot existed gets
  // backfilled from the live test rather than being regraded from scratch.
  const rule = {
    ruleMarksPerQuestion: test.marksPerQuestion,
    ruleNegativeMarking: test.negativeMarking,
    ruleDurationMinutes: test.durationMinutes,
  };

  const attemptId =
    existing
      ? (
          await prisma.testAttempt.update({
            where: { id: existing.id },
            data:
              existing.ruleMarksPerQuestion === null
                ? { ...rule, maxScore: test._count.questions * test.marksPerQuestion }
                : {},
          })
        ).id
      : (
          await prisma.testAttempt.create({
            data: {
              userId: user.id,
              testId,
              maxScore: test._count.questions * test.marksPerQuestion,
              ...rule,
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
    await prisma.bookmark.deleteMany({ where: { id: existing.id } });
    revalidatePath("/bookmarks");
    return { bookmarked: false };
  }

  await prisma.bookmark.create({ data: { userId: user.id, questionId } });
  revalidatePath("/bookmarks");
  return { bookmarked: true };
}
