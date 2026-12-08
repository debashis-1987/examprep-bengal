import { prisma } from "./prisma";
import { scoreAttempt, type SubmittedAnswer } from "./scoring";
import { checkSaveAnswer, finaliseAttempt, type SaveRejection } from "./attempt-rules";
import { touchStreak } from "./engagement";

export type SaveAnswerInput = {
  attemptId: string;
  userId: string;
  questionId: string;
  selectedOption: string | null;
  markedForReview: boolean;
  timeSpentSec: number;
  now?: number;
};

export type SaveAnswerOutcome =
  | { ok: true }
  | { ok: false; reason: SaveRejection };

/**
 * Persist a single answer, enforcing ownership, server-side deadline (with
 * grace), question membership and option validity. This is the exact logic the
 * `saveAnswerAction` server action runs; it lives here so it can be exercised
 * without a browser.
 */
export async function saveAnswerToAttempt(input: SaveAnswerInput): Promise<SaveAnswerOutcome> {
  const attempt = await prisma.testAttempt.findUnique({
    where: { id: input.attemptId },
    include: {
      test: {
        select: {
          durationMinutes: true,
          questions: { select: { questionId: true } },
        },
      },
    },
  });

  if (!attempt || attempt.userId !== input.userId || attempt.status !== "IN_PROGRESS") {
    return { ok: false, reason: "NOT_FOUND" };
  }

  const decision = checkSaveAnswer({
    isOwner: attempt.userId === input.userId,
    status: attempt.status,
    startedAt: attempt.startedAt,
    durationMinutes: attempt.ruleDurationMinutes ?? attempt.test.durationMinutes,
    testQuestionIds: attempt.test.questions.map((q) => q.questionId),
    questionId: input.questionId,
    selectedOption: input.selectedOption,
    now: input.now ?? Date.now(),
  });
  if (!decision.ok) return { ok: false, reason: decision.reason };

  const timeSpentSec = Number.isFinite(input.timeSpentSec)
    ? Math.max(0, Math.min(86_400, Math.round(input.timeSpentSec)))
    : 0;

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
      timeSpentSec,
    },
    update: {
      selectedOption: input.selectedOption,
      markedForReview: input.markedForReview,
      timeSpentSec,
    },
  });

  return { ok: true };
}

/**
 * Score and finalise an attempt atomically and idempotently. Returns whether the
 * attempt was transitioned by this call (false if it was already submitted).
 * Grades whatever answers are stored; the deadline never extends a submission.
 */
export async function submitAttempt(attemptId: string, userId: string): Promise<{
  ok: true;
  transitioned: boolean;
}> {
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

  if (!attempt || attempt.userId !== userId) {
    return { ok: true, transitioned: false };
  }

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
    // Grade with the rule the attempt started under; fall back to the live test only for
    // attempts created before the snapshot column existed.
    attempt.ruleMarksPerQuestion ?? attempt.test.marksPerQuestion,
    attempt.ruleNegativeMarking ?? attempt.test.negativeMarking
  );

  const updated = await prisma.$transaction((tx) =>
    finaliseAttempt(tx, attemptId, userId, result)
  );

  // Streaks count only for the daily quiz and the weekly mock, once per UTC
  // day. The transition guard means repeat submissions cannot inflate it.
  if (updated === 1) {
    const [daily, weekly] = await Promise.all([
      prisma.dailyQuiz.findUnique({ where: { testId: attempt.testId }, select: { id: true } }),
      prisma.weeklyMock.findUnique({ where: { testId: attempt.testId }, select: { id: true } }),
    ]);
    if (daily || weekly) {
      await touchStreak(prisma, userId);
    }
  }

  return { ok: true, transitioned: updated === 1 };
}
