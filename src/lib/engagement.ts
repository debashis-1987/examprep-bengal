import type { Prisma, PrismaClient } from "@prisma/client";
import {
  DAILY_QUIZ_MINUTES,
  DAILY_QUESTION_COUNT,
  addDays,
  appDayKey,
  difficultyPlan,
  hashString,
  isoWeekInfo,
  mulberry32,
  parseSections,
  rankDailyCandidates,
  resolveSectionSubject,
  appDayStart,
  weightedSample,
  type CandidateQuestion,
} from "./engagement-pure";

type Db = PrismaClient | Prisma.TransactionClient;

// ---------------------------------------------------------------------------
// Streaks
// ---------------------------------------------------------------------------

/**
 * Record a qualifying action (daily-quiz or weekly-mock submission) for the
 * user's streak. Increments at most once per UTC day, so page refreshes and
 * repeated submissions on the same day cannot inflate it.
 *
 * Returns the updated streak along with the day-count that changed (0 if the
 * action was already counted today).
 */
export async function touchStreak(
  db: Db,
  userId: string,
  now: Date = new Date()
): Promise<{ currentDays: number; longestDays: number; incremented: boolean }> {
  const today = appDayStart(now);
  const yesterday = addDays(today, -1);

  let existing = await db.userStreak.findUnique({ where: { userId } });
  if (!existing) {
    // Two first-ever submissions can race here; upsert + re-read instead of a create that throws P2002.
    await db.userStreak
      .upsert({
        where: { userId },
        create: { userId, currentDays: 1, longestDays: 1, lastActiveDate: today },
        update: {},
      })
      .catch(() => undefined);
    existing = await db.userStreak.findUnique({ where: { userId } });
    if (!existing) return { currentDays: 0, longestDays: 0, incremented: false };
    if (existing.lastActiveDate && existing.lastActiveDate.getTime() === today.getTime()) {
      return { currentDays: existing.currentDays, longestDays: existing.longestDays, incremented: true };
    }
  }

  if (existing.lastActiveDate) {
    const last = appDayStart(existing.lastActiveDate);
    if (last.getTime() === today.getTime()) {
      return { currentDays: existing.currentDays, longestDays: existing.longestDays, incremented: false };
    }
    const continues = last.getTime() === yesterday.getTime();
    const currentDays = continues ? existing.currentDays + 1 : 1;
    const longestDays = Math.max(existing.longestDays, currentDays);
    const updated = await db.userStreak.update({
      where: { userId },
      data: { currentDays, longestDays, lastActiveDate: today },
    });
    return { currentDays: updated.currentDays, longestDays: updated.longestDays, incremented: true };
  }

  const updated = await db.userStreak.update({
    where: { userId },
    data: { currentDays: 1, longestDays: Math.max(existing.longestDays, 1), lastActiveDate: today },
  });
  return { currentDays: updated.currentDays, longestDays: updated.longestDays, incremented: true };
}

/** Read a user's streak row, if any. */
export async function getStreak(db: Db, userId: string) {
  return db.userStreak.findUnique({ where: { userId } });
}

// ---------------------------------------------------------------------------
// Daily quiz
// ---------------------------------------------------------------------------

export type ExamWithTopics = {
  id: string;
  slug: string;
  name: string;
  shortName: string;
};

/**
 * Pick question ids for one exam's daily quiz.
 *
 * Exclusion set = questions the "users" have seen: any question that appears in
 * a SUBMITTED/IN_PROGRESS attempt in the last 30 days, plus anything logged in
 * DailyPick for the last 30 days (covers users with no history at all).
 */
async function pickDailyQuestionIds(
  db: Db,
  examId: string,
  day: Date
): Promise<string[]> {
  const cutoff = addDays(day, -30);

  const recentAttemptQuestions = await db.answer.findMany({
    where: {
      attempt: {
        test: { examId },
        startedAt: { gte: cutoff },
      },
    },
    select: { questionId: true },
    distinct: ["questionId"],
    take: 50_000,
  });
  const recentPicks = await db.dailyPick.findMany({
    where: { examId, date: { gte: cutoff, lt: day } },
    select: { questionId: true },
    take: 50_000,
  });

  const seen = new Set<string>([
    ...recentAttemptQuestions.map((r) => r.questionId),
    ...recentPicks.map((r) => r.questionId),
  ]);

  const candidates = await db.question.findMany({
    where: { examId, isActive: true },
    select: {
      id: true,
      createdAt: true,
      topic: { select: { weight: true } },
    },
    take: 5_000,
  });

  const unseen = candidates.filter((q) => !seen.has(q.id));
  const pool = (unseen.length >= DAILY_QUESTION_COUNT ? unseen : candidates).map(
    (q) => ({
      id: q.id,
      createdAt: q.createdAt,
      topicWeight: q.topic?.weight ?? 1,
    })
  );

  const random = mulberry32(hashString(`${examId}:${appDayKey(day)}:daily`));
  const ranked = rankDailyCandidates(pool, random).slice(0, DAILY_QUESTION_COUNT);
  return ranked.map((q) => q.id);
}

/**
 * Build (or return) the daily quiz for one exam on one day. Idempotent: a
 * second call for the same (exam, day) returns the existing row untouched.
 */
export async function ensureDailyQuiz(
  db: PrismaClient,
  exam: ExamWithTopics,
  day: Date = new Date()
): Promise<{ created: boolean; quizId: string; testId: string; questionCount: number }> {
  const date = appDayStart(day);

  const readExisting = async () => {
    const existing = await db.dailyQuiz.findUnique({
      where: { examId_date: { examId: exam.id, date } },
      select: { id: true, testId: true, test: { select: { _count: { select: { questions: true } } } } },
    });
    if (!existing) return null;
    return {
      created: false,
      quizId: existing.id,
      testId: existing.testId,
      questionCount: existing.test._count.questions,
    };
  };

  const existing = await readExisting();
  if (existing) return existing;

  const questionIds = await pickDailyQuestionIds(db, exam.id, date);
  if (questionIds.length === 0) {
    throw new Error(`No published questions for exam ${exam.slug}; cannot build a daily quiz.`);
  }

  const title = `Daily Quiz — ${exam.shortName} — ${appDayKey(date)}`;
  try {
    return await db.$transaction(async (tx) => {
      const test = await tx.test.create({
        data: {
          examId: exam.id,
          kind: "DAILY",
          title,
          description: `10 questions picked for ${exam.shortName} on ${appDayKey(date)}. Fresh set every day.`,
          durationMinutes: DAILY_QUIZ_MINUTES,
          marksPerQuestion: 1,
          negativeMarking: 0,
          published: true,
          questions: {
            create: questionIds.map((questionId, order) => ({ questionId, order })),
          },
        },
      });

      const quiz = await tx.dailyQuiz.create({
        data: { examId: exam.id, testId: test.id, date },
      });

      await tx.dailyPick.createMany({
        data: questionIds.map((questionId) => ({ examId: exam.id, questionId, date })),
      });

      return { created: true, quizId: quiz.id, testId: test.id, questionCount: questionIds.length };
    });
  } catch (error) {
    // A concurrent run (cron doubled up) may have won the race; the unique
    // constraint on (examId, date) rejects ours, so return theirs.
    const raced = await readExisting();
    if (raced) return raced;
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Weekly mock
// ---------------------------------------------------------------------------

type StageRow = {
  id: string;
  name: string;
  durationMinutes: number;
  totalQuestions: number;
  marksPerQuestion: number;
  negativeMarking: number;
  sectionsJson: string;
};

/**
 * Choose question ids matching a stage's exact section counts. Respects topic
 * weight when a section's pool is larger than needed and applies a 30/50/20
 * difficulty mix, falling back to whatever is available.
 */
/** Exported so script/build-practice-mocks.ts can build full-length papers from the same pool. */
export async function pickWeeklyQuestionIds(
  db: Db,
  examId: string,
  stage: StageRow,
  seed: string
): Promise<string[]> {
  const sections = parseSections(stage.sectionsJson);
  const all = await db.question.findMany({
    where: { examId, isActive: true },
    select: {
      id: true,
      createdAt: true,
      difficulty: true,
      subject: { select: { name: true } },
      topic: { select: { weight: true } },
    },
    take: 5_000,
  });

  const random = mulberry32(hashString(`${examId}:${seed}:weekly`));

  if (sections.length === 0) {
    // No pattern: best-effort full set by difficulty.
    const pool: CandidateQuestion[] = all.map((q) => ({
      id: q.id,
      subjectName: q.subject?.name ?? null,
      topicId: null,
      topicWeight: q.topic?.weight ?? 1,
      difficulty: q.difficulty,
      createdAt: q.createdAt,
    }));
    return pickByDifficulty(pool, stage.totalQuestions, random).map((q) => q.id);
  }

  const subjectNames = [...new Set(all.map((q) => q.subject?.name).filter((n): n is string => !!n))];
  const chosen: string[] = [];
  const used = new Set<string>();

  for (const section of sections) {
    const subject = resolveSectionSubject(section.name, subjectNames);
    const inSection = all.filter(
      (q) => (q.subject?.name ?? null) === (subject ?? null) && !used.has(q.id)
    );
    // A section may only be filled from its own subject. Widening to the whole pool used to
    // smuggle Indian Polity or Reasoning questions into an English section; a short section is
    // correct behaviour while the bank is still being populated.
    const sectionPool = inSection;

    const mapped: CandidateQuestion[] = sectionPool.map((q) => ({
      id: q.id,
      subjectName: q.subject?.name ?? null,
      topicId: null,
      topicWeight: q.topic?.weight ?? 1,
      difficulty: q.difficulty,
      createdAt: q.createdAt,
    }));

    const picked = pickForSection(mapped, section.questions, random);
    for (const q of picked) {
      if (!used.has(q.id)) {
        used.add(q.id);
        chosen.push(q.id);
      }
    }
  }

  // Pad if the bank was too thin for the pattern (never fail the build) - but only with questions
  // from subjects the pattern names, never from unrelated ones.
  const patternSubjects = new Set(
    sections
      .map((section) => resolveSectionSubject(section.name, subjectNames))
      .filter((n): n is string => !!n)
  );
  if (chosen.length < stage.totalQuestions) {
    // Per-subject ceiling: padding must not push one subject past its sectionsJson quota.
    const quota = new Map<string, number>();
    for (const section of sections) {
      const name = resolveSectionSubject(section.name, subjectNames);
      if (name) quota.set(name, (quota.get(name) ?? 0) + section.questions);
    }
    const already = new Map<string, number>();
    for (const id of chosen) {
      const q = all.find((x) => x.id === id);
      const name = q?.subject?.name ?? "";
      already.set(name, (already.get(name) ?? 0) + 1);
    }
    const remaining = all
      .filter((q) => !used.has(q.id) && patternSubjects.has(q.subject?.name ?? ""))
      .filter((q) => {
        const name = q.subject?.name ?? "";
        return (already.get(name) ?? 0) < (quota.get(name) ?? 0);
      })
      .map((q) => ({ id: q.id, topicWeight: q.topic?.weight ?? 1 }));
    for (const q of weightedSample(remaining, stage.totalQuestions - chosen.length, random)) {
      if (!used.has(q.id)) {
        used.add(q.id);
        chosen.push(q.id);
      }
    }
  }

  return chosen;
}

function pickByDifficulty(pool: CandidateQuestion[], total: number, random: () => number): CandidateQuestion[] {
  const plan = difficultyPlan(total);
  const chosen: CandidateQuestion[] = [];
  const used = new Set<string>();
  for (const level of ["EASY", "MEDIUM", "HARD"] as const) {
    const bucket = pool.filter((q) => q.difficulty === level && !used.has(q.id));
    for (const q of weightedSample(bucket, plan[level], random)) {
      used.add(q.id);
      chosen.push(q);
    }
  }
  if (chosen.length < total) {
    const rest = pool.filter((q) => !used.has(q.id));
    for (const q of weightedSample(rest, total - chosen.length, random)) {
      used.add(q.id);
      chosen.push(q);
    }
  }
  return chosen.slice(0, total);
}

function pickForSection(pool: CandidateQuestion[], count: number, random: () => number): CandidateQuestion[] {
  if (count <= 0) return [];
  const plan = difficultyPlan(count);
  const chosen: CandidateQuestion[] = [];
  const used = new Set<string>();
  for (const level of ["EASY", "MEDIUM", "HARD"] as const) {
    const bucket = pool.filter((q) => q.difficulty === level && !used.has(q.id));
    for (const q of weightedSample(bucket, plan[level], random)) {
      used.add(q.id);
      chosen.push(q);
    }
  }
  // Top up from the remaining pool (any difficulty) if a bucket was empty.
  const remaining = pool.filter((q) => !used.has(q.id));
  for (const q of weightedSample(remaining, count - chosen.length, random)) {
    used.add(q.id);
    chosen.push(q);
  }
  return chosen.slice(0, count);
}

export type WeeklyMockSummary = {
  created: boolean;
  testId: string;
  isoYear: number;
  isoWeek: number;
  sectionCounts: Record<string, number>;
  questionCount: number;
};

/**
 * Build (or return) the current ISO week's weekly mock for one exam, using the
 * exam's first stage as the pattern. Idempotent per (exam, isoYear, isoWeek).
 */
export async function ensureWeeklyMock(
  db: PrismaClient,
  exam: ExamWithTopics,
  stage: StageRow | undefined,
  now: Date = new Date()
): Promise<WeeklyMockSummary> {
  const { isoYear, isoWeek } = isoWeekInfo(now);

  const countSections = (rows: { question: { subject: { name: string } | null } }[]) => {
    const counts: Record<string, number> = {};
    for (const r of rows) {
      const name = r.question.subject?.name ?? "General";
      counts[name] = (counts[name] ?? 0) + 1;
    }
    return counts;
  };

  const readExisting = async (): Promise<WeeklyMockSummary | null> => {
    const existing = await db.weeklyMock.findUnique({
      where: { examId_isoYear_isoWeek: { examId: exam.id, isoYear, isoWeek } },
      select: {
        testId: true,
        test: {
          select: {
            _count: { select: { questions: true } },
            questions: { select: { question: { select: { subject: { select: { name: true } } } } } },
          },
        },
      },
    });
    if (!existing) return null;
    return {
      created: false,
      testId: existing.testId,
      isoYear,
      isoWeek,
      sectionCounts: countSections(existing.test.questions),
      questionCount: existing.test._count.questions,
    };
  };

  const existing = await readExisting();
  if (existing) return existing;

  const questionIds = stage
    ? await pickWeeklyQuestionIds(db, exam.id, stage, `${isoYear}-W${isoWeek}`)
    : [];
  if (questionIds.length === 0) {
    throw new Error(`No questions available to build a weekly mock for ${exam.slug}.`);
  }

  try {
    return await db.$transaction(async (tx) => {
      const test = await tx.test.create({
        data: {
          examId: exam.id,
          kind: "WEEKLY",
          title: `Weekly Mock — ${exam.shortName} — W${isoWeek}`,
          description: stage
            ? `Auto-built to the ${stage.name} pattern. Weekly mock for ISO week ${isoWeek} of ${isoYear}.`
            : `Auto-built weekly mock for ISO week ${isoWeek} of ${isoYear}.`,
          durationMinutes: stage?.durationMinutes ?? 60,
          marksPerQuestion: stage?.marksPerQuestion ?? 1,
          negativeMarking: stage?.negativeMarking ?? 0,
          published: true,
          questions: {
            create: questionIds.map((questionId, order) => ({ questionId, order })),
          },
        },
        include: {
          questions: { select: { question: { select: { subject: { select: { name: true } } } } } },
        },
      });

      await tx.weeklyMock.create({
        data: {
          examId: exam.id,
          testId: test.id,
          isoYear,
          isoWeek,
          stageId: stage?.id ?? null,
        },
      });

      return {
        created: true,
        testId: test.id,
        isoYear,
        isoWeek,
        sectionCounts: countSections(test.questions),
        questionCount: test.questions.length,
      };
    });
  } catch (error) {
    const raced = await readExisting();
    if (raced) return raced;
    throw error;
  }
}
