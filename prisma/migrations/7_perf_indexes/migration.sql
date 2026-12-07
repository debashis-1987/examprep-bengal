-- DropIndex
DROP INDEX "Question_examId_idx";

-- DropIndex
DROP INDEX "TestAttempt_userId_idx";

-- DropIndex
DROP INDEX "TestAttempt_testId_idx";

-- CreateIndex
CREATE INDEX "Question_examId_isActive_topicId_idx" ON "Question"("examId", "isActive", "topicId");

-- CreateIndex
CREATE INDEX "TestAttempt_userId_startedAt_idx" ON "TestAttempt"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "TestAttempt_testId_status_idx" ON "TestAttempt"("testId", "status");

-- CreateIndex
CREATE INDEX "Answer_questionId_idx" ON "Answer"("questionId");
