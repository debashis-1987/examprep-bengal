import { prisma } from "./prisma";
import { scoreAttempt, type SubmittedAnswer } from "./scoring";
import { checkSaveAnswer, type SaveRejection } from "./attempt-rules";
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
  const timeSpentSec = Number.isFinite(input.timeSpentSec)
    ? Math.max(0, Math.min(86_400, Math.round(input.timeSpentSec)))
    : 0;

  // Everything happens inside one transaction, and the first statement is a no-op update of the
  // attempt row: it takes a row lock, so a concurrent submit cannot finalise between the status
  // check and the answer write. Without it an answer could be stored after the attempt was graded
  // (never counted) or after the deadline.
  return prisma.$transaction(async (tx) => {
    const stillOpen = await tx.testAttempt.updateMany({
      where: { id: input.attemptId, userId: input.userId, status: "IN_PROGRESS" },
      data: { status: "IN_PROGRESS" },
    });
    if (stillOpen.count === 0) {
      return { ok: false, reason: "NOT_FOUND" } as const;
    }

    const attempt = await tx.testAttempt.findUnique({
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
    if (!attempt) return { ok: false, reason: "NOT_FOUND" } as const;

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
    if (!decision.ok) return { ok: false, reason: decision.reason } as const;

    await tx.answer.upsert({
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

    return { ok: true } as const;
  });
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
  let updated = 0;
  let testId = "";

  await prisma.$transaction(async (tx) => {
    // Claim the transition FIRST. The UPDATE takes a row lock and is conditional on the status, so
    // exactly one concurrent writer can win; everyone else sees count 0 and does nothing (that is
    // the idempotency). Under READ COMMITTED a plain SELECT would not lock, and a saveAnswer
    // transaction could commit in the gap between reading the answers and finalising the attempt —
    // the candidate's answer would be visible on screen and absent from the score.
    const claim = await tx.testAttempt.updateMany({
      where: { id: attemptId, userId, status: "IN_PROGRESS" },
      data: { status: "SUBMITTED", submittedAt: new Date() },
    });
    if (claim.count === 0) return;

    // Everything below runs with the row already locked, so the answers read here are final for
    // grading purposes: a saveAnswer that started before us has committed (we waited on its lock),
    // and one that starts after us finds status = SUBMITTED and is rejected.
    const attempt = await tx.testAttempt.findUnique({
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

    if (!attempt) return;
    testId = attempt.testId;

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

    // The status transition is already done; this only writes the score onto the claimed row.
    await tx.testAttempt.update({
      where: { id: attemptId },
      data: {
        score: result.score,
        maxScore: result.maxScore,
        correct: result.correct,
        wrong: result.wrong,
        unattempted: result.unattempted,
      },
    });
    updated = 1;
  });

  // Streaks count only for the daily quiz and the weekly mock, once per UTC
  // day. The transition guard means repeat submissions cannot inflate it.
  if (updated === 1 && testId) {
    const [daily, weekly] = await Promise.all([
      prisma.dailyQuiz.findUnique({ where: { testId }, select: { id: true } }),
      prisma.weeklyMock.findUnique({ where: { testId }, select: { id: true } }),
    ]);
    if (daily || weekly) {
      await touchStreak(prisma, userId);
    }
  }

  return { ok: true, transitioned: updated === 1 };
}
