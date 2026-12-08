import { prisma } from "./prisma";
import {
  addDays,
  appDayKey,
  isoWeekInfo,
  parseSections,
  appDayStart,
} from "./engagement-pure";

/** A user's attempt summary on one test. */
export type AttemptSummary = {
  id: string;
  status: string;
  score: number;
  maxScore: number;
  submittedAt: Date | null;
};

export type TodayQuiz = {
  exam: { id: string; slug: string; name: string; shortName: string; accent: string };
  test: { id: string; title: string; durationMinutes: number; questionCount: number };
  date: string;
  attempt: AttemptSummary | null;
  /** 1-based position on yesterday's leaderboard, when the user took part. */
  yesterdayRank: number | null;
  yesterdayAttempts: number;
};

/**
 * Today's daily quiz per exam, plus the signed-in user's attempt state and
 * yesterday's leaderboard position. Safe when the builder has not run yet
 * (returns an empty list).
 */
export async function getTodayQuizzes(userId: string | null): Promise<TodayQuiz[]> {
  const today = appDayStart(new Date());
  const yesterday = addDays(today, -1);

  const quizzes = await prisma.dailyQuiz.findMany({
    where: { date: today, exam: { isActive: true } },
    orderBy: { exam: { createdAt: "asc" } },
    select: {
      date: true,
      exam: { select: { id: true, slug: true, name: true, shortName: true, accent: true } },
      test: {
        select: {
          id: true,
          title: true,
          durationMinutes: true,
          _count: { select: { questions: true } },
        },
      },
    },
  });
  if (quizzes.length === 0) return [];

  const testIds = quizzes.map((q) => q.test.id);
  const userAttempts = userId
    ? await prisma.testAttempt.findMany({
        where: { userId, testId: { in: testIds } },
        orderBy: { startedAt: "desc" },
        take: 100,
        select: { id: true, status: true, score: true, maxScore: true, submittedAt: true, testId: true },
      })
    : [];
  const attemptByTest = new Map<string, AttemptSummary>();
  for (const a of userAttempts) {
    if (a.status === "SUBMITTED" && attemptByTest.get(a.testId)?.status === "SUBMITTED") continue;
    if (attemptByTest.has(a.testId)) continue;
    attemptByTest.set(a.testId, {
      id: a.id,
      status: a.status,
      score: a.score,
      maxScore: a.maxScore,
      submittedAt: a.submittedAt,
    });
  }

  const yesterdayQuizzes = await prisma.dailyQuiz.findMany({
    where: { date: yesterday, examId: { in: quizzes.map((q) => q.exam.id) } },
    select: { testId: true, examId: true },
  });
  const yTestByExam = new Map(yesterdayQuizzes.map((q) => [q.examId, q.testId]));

  const ranks = new Map<string, { rank: number; total: number }>();
  if (userId) {
    for (const quiz of quizzes) {
      const yTestId = yTestByExam.get(quiz.exam.id);
      if (!yTestId) continue;
      const submitted = await prisma.testAttempt.findMany({
        where: { testId: yTestId, status: "SUBMITTED" },
        orderBy: [{ score: "desc" }, { submittedAt: "asc" }],
        take: 1000,
        select: { userId: true, score: true },
      });
      const index = submitted.findIndex((a) => a.userId === userId);
      if (index >= 0) {
        ranks.set(quiz.exam.id, { rank: index + 1, total: submitted.length });
      }
    }
  }

  return quizzes.map((q) => {
    const rank = ranks.get(q.exam.id);
    return {
      exam: q.exam,
      test: {
        id: q.test.id,
        title: q.test.title,
        durationMinutes: q.test.durationMinutes,
        questionCount: q.test._count.questions,
      },
      date: appDayKey(q.date),
      attempt: attemptByTest.get(q.test.id) ?? null,
      yesterdayRank: rank?.rank ?? null,
      yesterdayAttempts: rank?.total ?? 0,
    };
  });
}

export type WeeklyMockCard = {
  exam: { id: string; slug: string; name: string; shortName: string; accent: string };
  isoYear: number;
  isoWeek: number;
  sections: { name: string; questions: number }[];
  durationMinutes: number;
  negativeMarking: number;
  totalQuestions: number;
  stageName: string | null;
  testId: string | null;
  attempt: AttemptSummary | null;
  /** ISO instant the current week (or next week, if none yet) closes. */
  closesAt: string;
  isCurrent: boolean;
};

export type PastWeeklyResult = {
  examShortName: string;
  examSlug: string;
  title: string;
  isoYear: number;
  isoWeek: number;
  score: number;
  maxScore: number;
  submittedAt: Date | null;
  attemptId: string;
};

/**
 * Per exam: the current ISO-week mock (if built) or a placeholder for the next
 * one, plus the user's past weekly results. Uses exam stages for the pattern.
 */
export async function getWeeklyMocks(
  userId: string | null
): Promise<{ cards: WeeklyMockCard[]; past: PastWeeklyResult[] }> {
  const now = new Date();
  const { isoYear, isoWeek, weekEnd } = isoWeekInfo(now);
  const closesAt = new Date(weekEnd.getTime() + 1000).toISOString();

  const exams = await prisma.exam.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      slug: true,
      name: true,
      shortName: true,
      accent: true,
      stages: { orderBy: { name: "asc" }, take: 1 },
      weeklyMocks: {
        where: { isoYear, isoWeek },
        take: 1,
        select: {
          testId: true,
          test: {
            select: {
              durationMinutes: true,
              negativeMarking: true,
              _count: { select: { questions: true } },
            },
          },
        },
      },
      _count: { select: { questions: { where: { isActive: true } } } },
    },
  });

  const testIds = exams.flatMap((e) => (e.weeklyMocks[0] ? [e.weeklyMocks[0].testId] : []));
  const attempts = userId && testIds.length
    ? await prisma.testAttempt.findMany({
        where: { userId, testId: { in: testIds } },
        orderBy: { startedAt: "desc" },
        take: 100,
        select: { id: true, status: true, score: true, maxScore: true, submittedAt: true, testId: true },
      })
    : [];
  const attemptByTest = new Map<string, AttemptSummary>();
  for (const a of attempts) {
    if (attemptByTest.has(a.testId)) continue;
    attemptByTest.set(a.testId, {
      id: a.id,
      status: a.status,
      score: a.score,
      maxScore: a.maxScore,
      submittedAt: a.submittedAt,
    });
  }

  const cards: WeeklyMockCard[] = exams
    .filter((e) => e._count.questions > 0)
    .map((e) => {
      const stage = e.stages[0];
      const mock = e.weeklyMocks[0];
      const sections = stage ? parseSections(stage.sectionsJson) : [];
      return {
        exam: { id: e.id, slug: e.slug, name: e.name, shortName: e.shortName, accent: e.accent },
        isoYear,
        isoWeek,
        sections,
        durationMinutes: mock?.test.durationMinutes ?? stage?.durationMinutes ?? 0,
        negativeMarking: mock?.test.negativeMarking ?? stage?.negativeMarking ?? 0,
        totalQuestions: mock?.test._count.questions ?? stage?.totalQuestions ?? 0,
        stageName: stage?.name ?? null,
        testId: mock?.testId ?? null,
        attempt: mock ? attemptByTest.get(mock.testId) ?? null : null,
        closesAt,
        isCurrent: Boolean(mock),
      };
    });

  const past = userId
    ? await prisma.testAttempt.findMany({
        where: {
          userId,
          status: "SUBMITTED",
          test: { weeklyMock: { isNot: null } },
        },
        orderBy: { submittedAt: "desc" },
        take: 12,
        select: {
          id: true,
          score: true,
          maxScore: true,
          submittedAt: true,
          test: {
            select: {
              title: true,
              exam: { select: { slug: true, shortName: true } },
              weeklyMock: { select: { isoYear: true, isoWeek: true } },
            },
          },
        },
      })
    : [];

  return {
    cards,
    past: past.map((p) => ({
      examShortName: p.test.exam.shortName,
      examSlug: p.test.exam.slug,
      title: p.test.title,
      isoYear: p.test.weeklyMock?.isoYear ?? 0,
      isoWeek: p.test.weeklyMock?.isoWeek ?? 0,
      score: p.score,
      maxScore: p.maxScore,
      submittedAt: p.submittedAt,
      attemptId: p.id,
    })),
  };
}

export type CaMonth = { key: string; label: string; count: number };

/** Current-affairs digests grouped by month, newest first. */
export async function getCaMonths(): Promise<CaMonth[]> {
  const digests = await prisma.note.findMany({
    where: { kind: "CA_DIGEST", publishedAt: { not: null, lte: new Date() } },
    orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
    take: 200,
    select: { publishedAt: true, updatedAt: true },
  });
  const counts = new Map<string, number>();
  for (const d of digests) {
    const date = d.publishedAt ?? d.updatedAt;
    const key = date.toISOString().slice(0, 7);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([key, count]) => ({
      key,
      label: new Date(`${key}-01T00:00:00.000Z`).toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }),
      count,
    }));
}

export async function getCaDigests(month?: string) {
  let publishedAt: { gte: Date; lt: Date } | undefined;
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const start = new Date(`${month}-01T00:00:00.000Z`);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);
    publishedAt = { gte: start, lt: end };
  }

  return prisma.note.findMany({
    // publishedAt, when supplied, is already a bounded range; otherwise only live digests.
    where: { kind: "CA_DIGEST", publishedAt: publishedAt ?? { not: null, lte: new Date() } },
    orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
    take: 60,
    select: {
      id: true,
      slug: true,
      title: true,
      titleBn: true,
      summary: true,
      summaryBn: true,
      publishedAt: true,
      updatedAt: true,
      exam: { select: { shortName: true, accent: true } },
    },
  });
}

/** One digest with its 10 headlines and 5 linked questions. */
export async function getCaDigestBySlug(slug: string) {
  const digest = await prisma.note.findFirst({
    where: { slug, kind: "CA_DIGEST", publishedAt: { not: null, lte: new Date() } },
    select: {
      id: true,
      slug: true,
      title: true,
      titleBn: true,
      summary: true,
      summaryBn: true,
      content: true,
      contentBn: true,
      headlinesJson: true,
      publishedAt: true,
      updatedAt: true,
      exam: { select: { slug: true, name: true, shortName: true, accent: true } },
    },
  });
  if (!digest) return null;

  const questions = await prisma.question.findMany({
    where: { caDigestId: digest.id, isActive: true },
    orderBy: { createdAt: "asc" },
    take: 10,
    select: {
      id: true,
      correctOption: true,
      texts: true,
      subject: { select: { name: true } },
    },
  });

  return { digest, questions };
}

/** Minimal digest list for the RSS feed. */
export async function getCaFeedRows() {
  return prisma.note.findMany({
    where: { kind: "CA_DIGEST", publishedAt: { not: null, lte: new Date() } },
    orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
    take: 50,
    select: { slug: true, title: true, summary: true, publishedAt: true, updatedAt: true },
  });
}
