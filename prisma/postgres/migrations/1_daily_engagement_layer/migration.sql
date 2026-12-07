-- AlterTable
ALTER TABLE "Topic" ADD COLUMN "weight" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "Note" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'NOTE';
ALTER TABLE "Note" ADD COLUMN "headlinesJson" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "Note" ADD COLUMN "publishedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Question" ADD COLUMN "caDigestId" TEXT;

-- CreateTable
CREATE TABLE "DailyQuiz" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "testId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DailyQuiz_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyPick" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DailyPick_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeeklyMock" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "testId" TEXT NOT NULL,
    "isoYear" INTEGER NOT NULL,
    "isoWeek" INTEGER NOT NULL,
    "stageId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeeklyMock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserStreak" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "currentDays" INTEGER NOT NULL DEFAULT 0,
    "longestDays" INTEGER NOT NULL DEFAULT 0,
    "lastActiveDate" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserStreak_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DailyQuiz_examId_date_key" ON "DailyQuiz"("examId", "date");
CREATE INDEX "DailyQuiz_date_idx" ON "DailyQuiz"("date");
CREATE UNIQUE INDEX "DailyQuiz_testId_key" ON "DailyQuiz"("testId");

-- CreateIndex
CREATE UNIQUE INDEX "DailyPick_examId_questionId_date_key" ON "DailyPick"("examId", "questionId", "date");
CREATE INDEX "DailyPick_date_idx" ON "DailyPick"("date");
CREATE INDEX "DailyPick_examId_date_idx" ON "DailyPick"("examId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyMock_examId_isoYear_isoWeek_key" ON "WeeklyMock"("examId", "isoYear", "isoWeek");
CREATE INDEX "WeeklyMock_isoYear_isoWeek_idx" ON "WeeklyMock"("isoYear", "isoWeek");
CREATE UNIQUE INDEX "WeeklyMock_testId_key" ON "WeeklyMock"("testId");

-- CreateIndex
CREATE UNIQUE INDEX "UserStreak_userId_key" ON "UserStreak"("userId");

-- CreateIndex
CREATE INDEX "Note_kind_publishedAt_idx" ON "Note"("kind", "publishedAt");

-- CreateIndex
CREATE INDEX "Question_caDigestId_idx" ON "Question"("caDigestId");

-- AddForeignKey
ALTER TABLE "DailyQuiz" ADD CONSTRAINT "DailyQuiz_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DailyQuiz" ADD CONSTRAINT "DailyQuiz_testId_fkey" FOREIGN KEY ("testId") REFERENCES "Test"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyPick" ADD CONSTRAINT "DailyPick_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DailyPick" ADD CONSTRAINT "DailyPick_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyMock" ADD CONSTRAINT "WeeklyMock_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WeeklyMock" ADD CONSTRAINT "WeeklyMock_testId_fkey" FOREIGN KEY ("testId") REFERENCES "Test"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserStreak" ADD CONSTRAINT "UserStreak_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Question" ADD CONSTRAINT "Question_caDigestId_fkey" FOREIGN KEY ("caDigestId") REFERENCES "Note"("id") ON DELETE SET NULL ON UPDATE CASCADE;
