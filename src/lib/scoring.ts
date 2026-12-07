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

export function scoreAttempt(
  questions: ScorableQuestion[],
  answers: SubmittedAnswer[],
  marksPerQuestion: number,
  negativeMarking: number
): ScoreResult {
  const answerMap = new Map(answers.map((a) => [a.questionId, a.selectedOption]));
  let correct = 0;
  let wrong = 0;
  let unattempted = 0;

  for (const q of questions) {
    const selected = answerMap.get(q.id) ?? null;
    if (!selected) unattempted += 1;
    else if (selected === q.correctOption) correct += 1;
    else wrong += 1;
  }

  const raw = correct * marksPerQuestion - wrong * negativeMarking;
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
