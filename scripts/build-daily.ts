/**
 * Build today's daily quiz for every exam that has published questions.
 *
 *   npx tsx scripts/build-daily.ts
 *   npx tsx scripts/build-daily.ts --date=2026-12-07   # backfill a specific day
 *
 * Idempotent: re-running for the same day returns the existing DailyQuiz row and
 * never creates a second one. Safe to run from cron twice.
 */
import { PrismaClient } from "@prisma/client";
import { ensureDailyQuiz } from "../src/lib/engagement";
import { appDayKey, appDayStart } from "../src/lib/engagement-pure";

const prisma = new PrismaClient();

function parseDateArg(): Date {
  const arg = process.argv.find((a) => a.startsWith("--date="));
  if (!arg) return new Date();
  const raw = arg.slice("--date=".length);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    throw new Error(`Invalid --date=${raw}; expected YYYY-MM-DD`);
  }
  const parsed = new Date(`${raw}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) throw new Error(`Invalid date: ${raw}`);
  return parsed;
}

async function main() {
  const day = appDayStart(parseDateArg());
  console.log(`Building daily quizzes for ${appDayKey(day)} …`);

  const exams = await prisma.exam.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      slug: true,
      name: true,
      shortName: true,
      _count: { select: { questions: { where: { isActive: true } } } },
    },
  });

  const eligible = exams.filter((e) => e._count.questions > 0);
  if (eligible.length === 0) {
    console.log("No exams with published questions; nothing to do.");
    return;
  }

  let created = 0;
  let existing = 0;
  for (const exam of eligible) {
    try {
      const result = await ensureDailyQuiz(prisma, exam, day);
      if (result.created) {
        created++;
        console.log(
          `  + ${exam.shortName}: created quiz with ${result.questionCount} questions (test ${result.testId})`
        );
      } else {
        existing++;
        console.log(
          `  = ${exam.shortName}: exists (quiz ${result.quizId}, ${result.questionCount} questions) — skipped`
        );
      }
    } catch (error) {
      console.error(
        `  ! ${exam.shortName}: ${error instanceof Error ? error.message : String(error)}`
      );
      process.exitCode = 1;
    }
  }

  console.log(
    `Done: ${created} created, ${existing} already existed for ${appDayKey(day)}.`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
