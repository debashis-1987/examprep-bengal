import { OPTION_KEYS } from "./scoring";

/**
 * Clock-skew grace period: answers are accepted for this long after the
 * server-computed deadline. It never extends an already-submitted attempt.
 */
export const SUBMIT_GRACE_MS = 30_000;

export function attemptDeadlineMs(startedAt: Date, durationMinutes: number) {
  return startedAt.getTime() + durationMinutes * 60_000 + SUBMIT_GRACE_MS;
}

export type SaveRejection = "TIME_UP" | "INVALID_QUESTION" | "NOT_FOUND" | "BAD_INPUT";

export type SaveContext = {
  isOwner: boolean;
  status: string;
  startedAt: Date;
  durationMinutes: number;
  testQuestionIds: string[];
  questionId: string;
  selectedOption: string | null;
  now: number;
};

/**
 * Pure decision function for `saveAnswerAction`. Kept separate so it can be
 * unit-tested and reused without a database. Order matters: ownership/status
 * first, then the server-side deadline, then question membership.
 */
export function checkSaveAnswer(ctx: SaveContext): { ok: true } | { ok: false; reason: SaveRejection } {
  if (!ctx.isOwner || ctx.status !== "IN_PROGRESS") {
    return { ok: false, reason: "NOT_FOUND" };
  }
  if (ctx.now > attemptDeadlineMs(ctx.startedAt, ctx.durationMinutes)) {
    return { ok: false, reason: "TIME_UP" };
  }
  if (!ctx.testQuestionIds.includes(ctx.questionId)) {
    return { ok: false, reason: "INVALID_QUESTION" };
  }
  if (
    ctx.selectedOption !== null &&
    !(OPTION_KEYS as string[]).includes(ctx.selectedOption)
  ) {
    return { ok: false, reason: "BAD_INPUT" };
  }
  return { ok: true };
}

export type ScoreFields = {
  score: number;
  maxScore: number;
  correct: number;
  wrong: number;
  unattempted: number;
};

type AttemptWriter = {
  testAttempt: {
    updateMany: (args: {
      where: { id: string; userId: string; status: string };
      data: Partial<ScoreFields> & { status: string; submittedAt: Date };
    }) => Promise<{ count: number }>;
  };
};

/**
 * Idempotent finalisation: only an attempt that is still IN_PROGRESS can be
 * scored. A second (or concurrent) submit matches zero rows, so it can never
 * double-score. Call this inside a transaction for atomicity.
 */
export async function finaliseAttempt(
  db: AttemptWriter,
  attemptId: string,
  userId: string,
  result: ScoreFields
): Promise<number> {
  const res = await db.testAttempt.updateMany({
    where: { id: attemptId, userId, status: "IN_PROGRESS" },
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
  return res.count;
}
