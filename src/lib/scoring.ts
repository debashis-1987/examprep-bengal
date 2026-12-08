export type OptionKey = "A" | "B" | "C" | "D";

export const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

export type ScorableQuestion = {
  id: string;
  correctOption: string;
};

export type SubmittedAnswer = {
  questionId: string;
  selectedOption: string | null;
};

export type ScoreResult = {
  score: number;
  maxScore: number;
  correct: number;
  wrong: number;
  unattempted: number;
  accuracy: number;
};

/** "a " and "A" are the same choice; anything that is not A–D is not an answer at all. */
function normaliseOption(value: string | null | undefined): OptionKey | null {
  if (value == null) return null;
  const v = value.trim().toUpperCase();
  return (OPTION_KEYS as string[]).includes(v) ? (v as OptionKey) : null;
}

export function scoreAttempt(
  questions: ScorableQuestion[],
  answers: SubmittedAnswer[],
  marksPerQuestion: number,
  negativeMarking: number
): ScoreResult {
  // A missing or non-finite marking value used to produce a persisted NaN score, and a negative
  // penalty value (how most exam configs store it) would ADD marks for a wrong answer. Refuse the
  // first, normalise the second, instead of mis-grading silently.
  if (!Number.isFinite(marksPerQuestion) || marksPerQuestion <= 0) {
    throw new Error(`invalid marksPerQuestion: ${marksPerQuestion}`);
  }
  if (!Number.isFinite(negativeMarking)) {
    throw new Error(`invalid negativeMarking: ${negativeMarking}`);
  }
  const penalty = Math.abs(negativeMarking);

  const answerMap = new Map(answers.map((a) => [a.questionId, a.selectedOption]));
  let correct = 0;
  let wrong = 0;
  let unattempted = 0;

  for (const q of questions) {
    const selected = normaliseOption(answerMap.get(q.id) ?? null);
    if (selected === null) {
      // Also catches " " and "a" vs "A": a blank is unattempted, not a wrong answer.
      unattempted += 1;
    } else if (selected === normaliseOption(q.correctOption)) {
      correct += 1;
    } else {
      wrong += 1;
    }
  }

  const raw = correct * marksPerQuestion - wrong * penalty;
  const maxScore = questions.length * marksPerQuestion;
  const attempted = correct + wrong;

  return {
    score: Math.round(raw * 100) / 100,
    maxScore: Math.round(maxScore * 100) / 100,
    correct,
    wrong,
    unattempted,
    accuracy: attempted ? Math.round((correct / attempted) * 100) : 0,
  };
}
