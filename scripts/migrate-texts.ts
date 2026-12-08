/**
 * Backfill QuestionText rows from legacy Question columns.
 *
 * Before the bilingual migration, question text lived on Question as
 * body/optionA-D/explanation. This script copies every such row into one
 * English QuestionText row (lang="en").
 *
 * It is idempotent: questions that already have an "en" text are skipped, and
 * once the legacy columns have been dropped (migration
 * 2_drop_question_text_columns) it simply reports zero rows to migrate.
 *
 * Usage:
 *   npx tsx scripts/migrate-texts.ts     # one-shot
 *   (also invoked automatically by prisma/seed.ts)
 */
import { PrismaClient } from "@prisma/client";

type LegacyQuestionRow = {
  id: string;
  body: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  explanation: string;
};

async function legacyColumnsExist(prisma: PrismaClient) {
  if (process.env.DATABASE_PROVIDER === "postgresql") {
    // On Postgres the baseline schema is created fresh (no pre-bilingual
    // `body` column ever existed), so there is nothing to backfill.
    return false;
  }
  const cols = await prisma.$queryRawUnsafe<Array<{ name: string }>>(
    "PRAGMA table_info(Question)"
  );
  return cols.some((c) => c.name === "body");
}

export async function migrateQuestionTexts(
  prisma: PrismaClient,
  log = false
): Promise<{ migrated: number; alreadyPresent: number }> {
  if (!(await legacyColumnsExist(prisma))) {
    // The legacy columns are gone. That is only safe if EVERY question already has an
    // English text row - otherwise text was dropped without being copied (e.g. someone ran
    // `prisma db push --accept-data-loss`). Never report success in that case.
    // Prisma client instead of raw SQL: raw identifiers are quoted in SQLite but fold to lowercase
    // in Postgres ("t.questionId" -> t.questionid), which crashed `npm run db:seed` on the server.
    const count = await prisma.question.count({ where: { texts: { none: { lang: "en" } } } });
    if (count > 0) {
      throw new Error(
        `DATA LOSS: ${count} question(s) have no English QuestionText row and the legacy columns ` +
          `are already dropped, so they cannot be recovered from this database. Restore from a ` +
          `backup (or re-seed) before continuing.`
      );
    }
    if (log) console.log("Legacy columns already dropped; every question has an en text. Nothing to migrate.");
    return { migrated: 0, alreadyPresent: 0 };
  }

  const rows = await prisma.$queryRawUnsafe<LegacyQuestionRow[]>(
    `SELECT q.id, q.body, q.optionA, q.optionB, q.optionC, q.optionD, q.explanation
       FROM "Question" q
      WHERE NOT EXISTS (
        SELECT 1 FROM "QuestionText" t WHERE t.questionId = q.id AND t.lang = 'en'
      )`
  );

  for (const row of rows) {
    await prisma.questionText.create({
      data: {
        questionId: row.id,
        lang: "en",
        stem: row.body,
        optionA: row.optionA,
        optionB: row.optionB,
        optionC: row.optionC,
        optionD: row.optionD,
        explanation: row.explanation,
      },
    });
  }

  if (log) {
    console.log(`Copied ${rows.length} question(s) into English QuestionText rows.`);
  }

  const total = await prisma.question.count();
  return { migrated: rows.length, alreadyPresent: total - rows.length };
}

async function main() {
  const prisma = new PrismaClient();
  try {
    const result = await migrateQuestionTexts(prisma, true);
    console.log(`Done: ${result.migrated} migrated, ${result.alreadyPresent} already present.`);
  } finally {
    await prisma.$disconnect();
  }
}

const invokedDirectly =
  typeof process.argv[1] === "string" &&
  process.argv[1].replace(/\\/g, "/").endsWith("scripts/migrate-texts.ts");

if (invokedDirectly) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
