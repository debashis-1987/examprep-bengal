-- AlterTable: topic selection weight for auto-built mocks.
ALTER TABLE "Topic" ADD COLUMN "weight" INTEGER NOT NULL DEFAULT 1;

-- RedefineTables: Note gains kind/headlines/publishedAt; Question gains caDigestId.
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Note" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examId" TEXT NOT NULL,
    "subjectId" TEXT,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "readMinutes" INTEGER NOT NULL DEFAULT 5,
    "kind" TEXT NOT NULL DEFAULT 'NOTE',
    "headlinesJson" TEXT NOT NULL DEFAULT '[]',
    "publishedAt" DATETIME,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Note_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Note_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Note" ("id", "examId", "subjectId", "slug", "title", "summary", "content", "readMinutes", "updatedAt")
SELECT "id", "examId", "subjectId", "slug", "title", "summary", "content", "readMinutes", "updatedAt" FROM "Note";
DROP TABLE "Note";
ALTER TABLE "new_Note" RENAME TO "Note";
CREATE UNIQUE INDEX "Note_slug_key" ON "Note"("slug");
CREATE INDEX "Note_examId_idx" ON "Note"("examId");
CREATE INDEX "Note_kind_publishedAt_idx" ON "Note"("kind", "publishedAt");

CREATE TABLE "new_Question" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examId" TEXT NOT NULL,
    "subjectId" TEXT,
    "topicId" TEXT,
    "correctOption" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL DEFAULT 'MEDIUM',
    "imageUrl" TEXT,
    "sourceRef" TEXT,
    "stemHash" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "caDigestId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Question_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Question_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Question_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Question_caDigestId_fkey" FOREIGN KEY ("caDigestId") REFERENCES "Note" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Question" ("id", "examId", "subjectId", "topicId", "correctOption", "difficulty", "imageUrl", "sourceRef", "stemHash", "isActive", "createdAt")
SELECT "id", "examId", "subjectId", "topicId", "correctOption", "difficulty", "imageUrl", "sourceRef", "stemHash", "isActive", "createdAt" FROM "Question";
DROP TABLE "Question";
ALTER TABLE "new_Question" RENAME TO "Question";
CREATE UNIQUE INDEX "Question_stemHash_key" ON "Question"("stemHash");
CREATE INDEX "Question_examId_isActive_topicId_idx" ON "Question"("examId", "isActive", "topicId");
CREATE INDEX "Question_subjectId_idx" ON "Question"("subjectId");
CREATE INDEX "Question_topicId_idx" ON "Question"("topicId");
CREATE INDEX "Question_isActive_idx" ON "Question"("isActive");
CREATE INDEX "Question_caDigestId_idx" ON "Question"("caDigestId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateTable
CREATE TABLE "DailyQuiz" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examId" TEXT NOT NULL,
    "testId" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DailyQuiz_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DailyQuiz_testId_fkey" FOREIGN KEY ("testId") REFERENCES "Test" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DailyPick" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DailyPick_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DailyPick_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "WeeklyMock" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examId" TEXT NOT NULL,
    "testId" TEXT NOT NULL,
    "isoYear" INTEGER NOT NULL,
    "isoWeek" INTEGER NOT NULL,
    "stageId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "WeeklyMock_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "WeeklyMock_testId_fkey" FOREIGN KEY ("testId") REFERENCES "Test" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "UserStreak" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "currentDays" INTEGER NOT NULL DEFAULT 0,
    "longestDays" INTEGER NOT NULL DEFAULT 0,
    "lastActiveDate" DATETIME,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "UserStreak_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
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
