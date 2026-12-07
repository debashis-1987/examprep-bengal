import { prisma } from "./prisma";

export async function getExamCards() {
  const exams = await prisma.exam.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      // Public counts must match what the exam page actually lists: only
      // active questions and published tests.
      _count: {
        select: {
          questions: { where: { isActive: true } },
          tests: { where: { published: true } },
          notes: true,
        },
      },
    },
  });
  return exams;
}

export async function getExamBySlug(slug: string) {
  return prisma.exam.findUnique({
    where: { slug },
    include: {
      subjects: { orderBy: { name: "asc" } },
      topics: { orderBy: [{ path: "asc" }] },
      stages: { orderBy: { name: "asc" } },
      tests: {
        where: { published: true },
        orderBy: { createdAt: "asc" },
        include: { _count: { select: { questions: true } } },
      },
      notes: {
        orderBy: { updatedAt: "desc" },
        include: { subject: { select: { name: true } } },
      },
      _count: { select: { questions: { where: { isActive: true } } } },
    },
  });
}

export async function getTestForAttempt(testId: string) {
  return prisma.test.findUnique({
    where: { id: testId },
    include: {
      exam: true,
      questions: {
        orderBy: { order: "asc" },
        include: {
          question: {
            include: {
              subject: { select: { name: true } },
              texts: true,
            },
          },
        },
      },
    },
  });
}

export async function getAttemptFull(attemptId: string, userId: string) {
  return prisma.testAttempt.findFirst({
    where: { id: attemptId, userId },
    include: {
      answers: true,
      test: {
        include: {
          exam: true,
          questions: {
            orderBy: { order: "asc" },
            include: {
              question: {
                include: {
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

export async function getNotesIndex() {
  const notes = await prisma.note.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      exam: { select: { slug: true, shortName: true, accent: true } },
      subject: { select: { name: true } },
    },
  });
  return notes;
}

export async function getNoteBySlug(slug: string) {
  return prisma.note.findUnique({
    where: { slug },
    include: {
      exam: { select: { slug: true, name: true, shortName: true } },
      subject: { select: { name: true } },
    },
  });
}

export async function getDashboardData(userId: string) {
  const [attempts, examCount, noteCount, bookmarkCount] = await Promise.all([
    prisma.testAttempt.findMany({
      where: { userId },
      orderBy: { startedAt: "desc" },
      include: {
        test: {
          include: { exam: { select: { shortName: true, slug: true } } },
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
    include: {
      question: {
        include: {
          exam: { select: { shortName: true, slug: true } },
          subject: { select: { name: true } },
          texts: true,
        },
      },
    },
  });
}
