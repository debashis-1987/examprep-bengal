-- AlterTable
ALTER TABLE "TestAttempt" ADD COLUMN "ruleMarksPerQuestion" DOUBLE PRECISION;
ALTER TABLE "TestAttempt" ADD COLUMN "ruleNegativeMarking" DOUBLE PRECISION;
ALTER TABLE "TestAttempt" ADD COLUMN "ruleDurationMinutes" INTEGER;
