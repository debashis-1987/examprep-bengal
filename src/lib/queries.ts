import { cache } from "react";
import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";

/**
 * Public catalogue data (exams, notes) is read on every visitor's request, so
 * it is cached at the data layer with `unstable_cache` and tagged. Mutations
 * call `revalidateTag("exams")` / `revalidateTag("notes")` to invalidate.
 *
 * Session-scoped queries (dashboard, bookmarks, attempts) are not cached — they
 * differ per user and must always reflect the latest write.
 */

/** Upper bound for unbounded-looking page queries, so nothing ever loads a full table. */
export const NOTES_PAGE_SIZE = 12;

export const getExamCards = unstable_cache(
  async () => {
    return prisma.exam.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "asc" },
      take: 100,
      select: {
        id: true,
        slug: true,
        name: true,
        shortName: true,
        category: true,
        description: true,
        // Public counts must match what the exam page actually lists: only
        // active questions and published tests.
        _count: {
          select: {
            questions: { where: { isActive: true } },
            tests: { where: { published: true, kind: "MANUAL" } },
            notes: { where: { kind: "NOTE", publishedAt: { not: null } } },
          },
        },
      },
    });
  },
  ["exam-cards"],
  { tags: ["exams"] }
);

/**
 * Single exam with exactly the relations the exam page renders — a `select`
 * rather than `include`-everything so we never pull columns we throw away.
 * Wrapped in React `cache()` so `generateMetadata` and the page share one query
 * per request instead of fetching twice.
 */
export const getExamBySlug = cache(
  unstable_cache(
    async (slug: string) => {
      return prisma.exam.findFirst({
        // A hidden exam is not reachable by URL either - it must 404, not render.
        where: { slug, isActive: true },
        select: {
          id: true,
          slug: true,
          name: true,
          shortName: true,
          category: true,
          description: true,
          subjects: { orderBy: { name: "asc" }, select: { id: true, name: true } },
          topics: {
            orderBy: [{ path: "asc" }],
            take: 300,
            select: { id: true, nameEn: true, path: true },
          },
          stages: {
            orderBy: { name: "asc" },
            select: {
              id: true,
              name: true,
              durationMinutes: true,
              totalQuestions: true,
              marksPerQuestion: true,
              negativeMarking: true,
              sectionsJson: true,
            },
          },
          tests: {
            where: { published: true, kind: "MANUAL" },
            orderBy: { createdAt: "asc" },
            take: 100,
            select: {
              id: true,
              title: true,
              description: true,
              durationMinutes: true,
              marksPerQuestion: true,
              negativeMarking: true,
              _count: { select: { questions: true } },
            },
          },
          notes: {
            where: { kind: "NOTE", publishedAt: { not: null } },
            orderBy: { updatedAt: "desc" },
            take: 60,
            select: {
              id: true,
              slug: true,
              title: true,
              summary: true,
              readMinutes: true,
              updatedAt: true,
              subjectId: true,
              subject: { select: { name: true } },
            },
          },
          _count: { select: { questions: { where: { isActive: true } } } },
        },
      });
    },
    ["exam-by-slug"],
    { tags: ["exams"] }
  )
);

const getNotesPageCached = unstable_cache(
  async (page: number) => {
    const skip = (page - 1) * NOTES_PAGE_SIZE;
    const [notes, total] = await Promise.all([
      prisma.note.findMany({
        // Hidden exams (WBCS, IBPS) must not leak here just because their notes exist.
        where: { kind: "NOTE", publishedAt: { not: null }, exam: { isActive: true } },
        orderBy: { updatedAt: "desc" },
        skip,
        take: NOTES_PAGE_SIZE,
        select: {
          id: true,
          slug: true,
          title: true,
          summary: true,
          readMinutes: true,
          exam: { select: { slug: true, shortName: true, accent: true } },
          subject: { select: { name: true } },
        },
      }),
      prisma.note.count({ where: { kind: "NOTE", publishedAt: { not: null }, exam: { isActive: true } } }),
    ]);
    const pageCount = Math.max(1, Math.ceil(total / NOTES_PAGE_SIZE));
    return { notes, total, page, pageCount };
  },
  ["notes-page"],
  { tags: ["notes"] }
);

/** Paginated notes index (1-based page). */
export async function getNotesPage(page = 1) {
  const safePage = Math.max(1, Math.floor(page));
  return getNotesPageCached(safePage);
}

/** Single note, request-deduped so metadata + page share one query. */
export const getNoteBySlug = cache(
  unstable_cache(
    async (slug: string) => {
      return prisma.note.findFirst({
        where: { slug, kind: "NOTE", publishedAt: { not: null } },
        select: {
          id: true,
          slug: true,
          title: true,
          titleBn: true,
          summary: true,
          summaryBn: true,
          content: true,
          contentBn: true,
          readMinutes: true,
          updatedAt: true,
          exam: { select: { slug: true, name: true, shortName: true } },
          subject: { select: { name: true } },
        },
      });
    },
    ["note-by-slug"],
    { tags: ["notes"] }
  )
);

export async function getAttemptFull(attemptId: string, userId: string) {
  return prisma.testAttempt.findFirst({
    where: { id: attemptId, userId },
    select: {
      id: true,
      status: true,
      startedAt: true,
      score: true,
      maxScore: true,
      correct: true,
      wrong: true,
      unattempted: true,
      answers: {
        select: {
          questionId: true,
          selectedOption: true,
          markedForReview: true,
        },
      },
      // Rule snapshot: the runner grades and times an in-flight attempt by these, not by the
      // live test row (an edit must not move the deadline mid-attempt).
      ruleDurationMinutes: true,
      ruleMarksPerQuestion: true,
      ruleNegativeMarking: true,
      test: {
        select: {
          id: true,
          title: true,
          durationMinutes: true,
          marksPerQuestion: true,
          negativeMarking: true,
          exam: { select: { shortName: true, slug: true } },
          questions: {
            orderBy: { order: "asc" },
            select: {
              question: {
                select: {
                  id: true,
                  imageUrl: true,
                  correctOption: true,
                  subject: { select: { name: true } },
                  texts: true,
                },
              },
            },
          },
        },
      },
    },
  });
}

export async function getDashboardData(userId: string) {
  const [attempts, examCount, noteCount, bookmarkCount] = await Promise.all([
    prisma.testAttempt.findMany({
      where: { userId },
      orderBy: { startedAt: "desc" },
      take: 100,
      select: {
        id: true,
        status: true,
        startedAt: true,
        score: true,
        maxScore: true,
        correct: true,
        wrong: true,
        test: {
          select: {
            title: true,
            exam: { select: { shortName: true, slug: true } },
          },
        },
      },
    }),
    prisma.exam.count(),
    prisma.note.count(),
    prisma.bookmark.count({ where: { userId } }),
  ]);

  const submitted = attempts.filter((a) => a.status === "SUBMITTED");
  const totalTests = submitted.length;
  const avgScore = totalTests
    ? Math.round(
        submitted.reduce((sum, a) => sum + (a.maxScore ? (a.score / a.maxScore) * 100 : 0), 0) /
          totalTests
      )
    : 0;
  const bestScore = submitted.length
    ? Math.max(
        ...submitted.map((a) => (a.maxScore ? Math.round((a.score / a.maxScore) * 100) : 0))
      )
    : 0;
  const totalCorrect = submitted.reduce((s, a) => s + a.correct, 0);
  const totalWrong = submitted.reduce((s, a) => s + a.wrong, 0);

  return {
    attempts,
    submitted,
    stats: {
      totalTests,
      avgScore,
      bestScore,
      examCount,
      noteCount,
      bookmarkCount,
      totalCorrect,
      totalWrong,
    },
  };
}

export async function getBookmarks(userId: string) {
  return prisma.bookmark.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      question: {
        select: {
          id: true,
          correctOption: true,
          difficulty: true,
          exam: { select: { shortName: true, slug: true } },
          subject: { select: { name: true } },
          texts: true,
        },
      },
    },
  });
}
