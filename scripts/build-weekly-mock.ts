/**
 * Build the current ISO week's weekly mock for every exam that has a stage
 * pattern and enough published questions.
 *
 *   npx tsx scripts/build-weekly-mock.ts
 *   npx tsx scripts/build-weekly-mock.ts --date=2026-12-07   # target week
 *
 * Each mock is created to the exam stage's exact section counts, duration and
 * negative mark. Idempotent per (exam, ISO year, ISO week); safe for cron.
 */
import { PrismaClient } from "@prisma/client";
import { ensureWeeklyMock } from "../src/lib/engagement";
import { isoWeekInfo } from "../src/lib/engagement-pure";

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
  const now = parseDateArg();
  const { isoYear, isoWeek } = isoWeekInfo(now);
  console.log(`Building weekly mocks for ${isoYear}-W${isoWeek} …`);

  const exams = await prisma.exam.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      slug: true,
      name: true,
      shortName: true,
      stages: { orderBy: { name: "asc" }, take: 1 },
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
    const stage = exam.stages[0];
    if (!stage) {
      console.log(`  - ${exam.shortName}: no exam stage pattern, skipped`);
      continue;
    }
    try {
      const result = await ensureWeeklyMock(prisma, exam, stage, now);
      const breakdown = Object.entries(result.sectionCounts)
        .map(([name, n]) => `${name}:${n}`)
        .join(", ");
      if (result.created) {
        created++;
        console.log(
          `  + ${exam.shortName}: created ${result.questionCount}Q mock (${breakdown}) — test ${result.testId}`
        );
      } else {
        existing++;
        console.log(`  = ${exam.shortName}: exists (${breakdown}) — skipped`);
      }
    } catch (error) {
      console.error(
        `  ! ${exam.shortName}: ${error instanceof Error ? error.message : String(error)}`
      );
      process.exitCode = 1;
    }
  }

  console.log(
    `Done: ${created} created, ${existing} already existed for ${isoYear}-W${isoWeek}.`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
