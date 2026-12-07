-- CreateTable
CREATE TABLE "QuestionText" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "questionId" TEXT NOT NULL,
    "lang" TEXT NOT NULL,
    "stem" TEXT NOT NULL,
    "optionA" TEXT NOT NULL,
    "optionB" TEXT NOT NULL,
    "optionC" TEXT NOT NULL,
    "optionD" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    CONSTRAINT "QuestionText_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "QuestionText_questionId_idx" ON "QuestionText"("questionId");

-- CreateIndex
CREATE UNIQUE INDEX "QuestionText_questionId_lang_key" ON "QuestionText"("questionId", "lang");

-- Copy every existing Question into an English QuestionText row.
-- IDs are generated here (Prisma cuid() only applies on the client), so build
-- a stable id from the question id to keep the migration deterministic.
INSERT INTO "QuestionText" ("id", "questionId", "lang", "stem", "optionA", "optionB", "optionC", "optionD", "explanation")
SELECT
    'qt_en_' || "id",
    "id",
    'en',
    "body",
    "optionA",
    "optionB",
    "optionC",
    "optionD",
    "explanation"
FROM "Question";
