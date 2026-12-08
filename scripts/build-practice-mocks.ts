/**
 * Build full-length practice mocks per exam from the existing question bank.
 *
 *   npx tsx scripts/build-practice-mocks.ts                 # 4 per exam
 *   npx tsx scripts/build-practice-mocks.ts --per-exam=5
 *   npx tsx scripts/build-practice-mocks.ts --exam=wbssc-ssc --per-exam=2
 *
 * The weekly mock is one paper per exam per ISO week, so the ~3,000-question bank was
 * mostly invisible: only 60/100/100/75 questions surfaced each week. This script turns the
 * same pool into several MANUAL full papers per exam, each honouring the exam stage's section
 * counts, duration and negative marking. Idempotent per (exam, title): re-running fills in
 * whatever is missing and never duplicates a paper.
 */
import { PrismaClient } from "@prisma/client";
import { pickWeeklyQuestionIds } from "../src/lib/engagement";

const prisma = new PrismaClient();

function arg(name: string): string | undefined {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit?.slice(name.length + 3);
}

async function main() {
  const perExam = Math.max(1, Number(arg("per-exam") ?? 4));
  const onlyExam = arg("exam");

  const exams = await prisma.exam.findMany({
    where: { isActive: true, ...(onlyExam ? { slug: onlyExam } : {}) },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      slug: true,
      shortName: true,
      stages: { orderBy: { name: "asc" }, take: 1 },
      _count: { select: { questions: { where: { isActive: true } } } },
    },
  });

  let created = 0;
  let skipped = 0;

  for (const exam of exams) {
    const stage = exam.stages[0];
    if (!stage) {
      console.log(`  - ${exam.shortName}: no stage pattern, skipped`);
      continue;
    }
    const existing = new Map(
      (
        await prisma.test.findMany({
          where: { examId: exam.id, kind: "MANUAL" },
          select: { title: true },
        })
      ).map((t) => [t.title, true])
    );

    const used = new Set<string>();
    for (let i = 1; i <= perExam; i += 1) {
      const title = `${exam.shortName} Full Mock ${i}`;
      if (existing.has(title)) {
        skipped += 1;
        console.log(`  = ${exam.shortName}: "${title}" already exists`);
        continue;
      }
      // A different seed per paper; drop anything an earlier paper already took so the mocks
      // are genuinely different tests rather than the same questions reshuffled.
      const picked = await pickWeeklyQuestionIds(prisma, exam.id, stage, `practice-${i}`);
      const ids = picked.filter((id) => !used.has(id));
      const need = Math.ceil(stage.totalQuestions * 0.8);
      if (ids.length < need) {
        console.log(
          `  - ${exam.shortName}: only ${ids.length} unused questions for "${title}" (needs ${need}), skipped`
        );
        skipped += 1;
        continue;
      }
      ids.forEach((id) => used.add(id));

      await prisma.test.create({
        data: {
          examId: exam.id,
          kind: "MANUAL",
          title,
          description: `Full-length ${stage.name} paper: ${ids.length} questions, ${stage.durationMinutes} minutes, −${stage.negativeMarking} per wrong answer.`,
          durationMinutes: stage.durationMinutes,
          marksPerQuestion: stage.marksPerQuestion,
          negativeMarking: stage.negativeMarking,
          published: true,
          questions: { create: ids.map((questionId, order) => ({ questionId, order })) },
        },
      });
      created += 1;
      console.log(`  + ${exam.shortName}: created "${title}" (${ids.length}Q)`);
    }
  }

  console.log(`Done: ${created} created, ${skipped} skipped.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
