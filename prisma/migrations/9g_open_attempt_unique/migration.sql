-- One open attempt per (user, test): a double-click on Start can no longer create two.
-- Partial index, so any number of submitted attempts for the same pair stay allowed.
CREATE UNIQUE INDEX "TestAttempt_userId_testId_open_key"
  ON "TestAttempt"("userId", "testId")
  WHERE "status" = 'IN_PROGRESS';
