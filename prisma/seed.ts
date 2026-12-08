import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { seedExams, type SeedStage } from "./seed-data";
import { seedCurrentAffairs } from "./seed-current-affairs";
import { seedPatternFillers } from "./seed-filler";
import { slugify } from "../src/lib/utils";
import { hashStem } from "../src/lib/import";

const prisma = new PrismaClient();

/**
 * Seeding is upsert-only: it never deletes users, attempts or answers, so it is
 * safe to run against a populated database. It refuses to touch a production
 * database unless SEED_FORCE=1 is explicitly set.
 */
async function main() {
  if (process.env.NODE_ENV === "production" && process.env.SEED_FORCE !== "1") {
    console.error(
      "Refusing to seed: NODE_ENV=production. Re-run with SEED_FORCE=1 if you really mean it."
    );
    process.exit(1);
  }

  console.log("Seeding database (upsert-only)...");

  // Demo accounts are a production backdoor, not seed data: admin@examprep.in/admin1234 was live on
  // the deployed site until it was purged. They now require SEED_DEMO=1, and even then the password
  // must be provided (SEED_DEMO_PASSWORD) - never a hardcoded one.
  if (process.env.SEED_DEMO === "1") {
    const demoPassword = process.env.SEED_DEMO_PASSWORD;
    if (!demoPassword || demoPassword.length < 10) {
      throw new Error("SEED_DEMO=1 needs SEED_DEMO_PASSWORD (10+ chars); refusing to create demo accounts.");
    }
    const demoHash = await bcrypt.hash(demoPassword, 10);
    for (const [email, name, role] of [
      ["admin@examprep.in", "Demo Admin", "ADMIN"],
      ["student@examprep.in", "Demo Student", "STUDENT"],
    ] as const) {
      await prisma.user.upsert({
        where: { email },
        update: {},
        create: { email, name, passwordHash: demoHash, role },
      });
    }
    console.log("  (demo accounts created with SEED_DEMO_PASSWORD)");
  } else {
    console.log("  (skipping demo accounts; set SEED_DEMO=1 and SEED_DEMO_PASSWORD for local demos)");
  }

  for (const exam of seedExams) {
    const examData = {
      slug: exam.slug,
      name: exam.name,
      shortName: exam.shortName,
      category: exam.category,
      description: exam.description,
      accent: exam.accent,
      isActive: exam.isActive ?? true,
    };
    const createdExam = await prisma.exam.upsert({
      where: { slug: exam.slug },
      update: examData,
      create: examData,
    });

    const subjectMap = new Map<string, string>();
    for (const subjectName of exam.subjects) {
      const subject = await prisma.subject.upsert({
        where: { examId_name: { examId: createdExam.id, name: subjectName } },
        update: {},
        create: { examId: createdExam.id, name: subjectName },
      });
      subjectMap.set(subjectName, subject.id);
    }

    // Topics: create parents first so children can reference them.
    const topicByPath = new Map<string, string>();
    for (const topic of exam.topics ?? []) {
      const parentId = topic.parent ? topicByPath.get(topic.parent) ?? null : null;
      const createdTopic = await prisma.topic.upsert({
        where: { examId_path: { examId: createdExam.id, path: topic.path } },
        update: {
          parentId,
          slug: topic.slug,
          nameEn: topic.nameEn,
          nameBn: topic.nameBn,
          order: topic.order ?? 0,
        },
        create: {
          examId: createdExam.id,
          parentId,
          slug: topic.slug,
          nameEn: topic.nameEn,
          nameBn: topic.nameBn,
          path: topic.path,
          order: topic.order ?? 0,
        },
      });
      topicByPath.set(topic.path, createdTopic.id);
    }

    // Stages.
    const stageByName = new Map<string, SeedStage>();
    for (const stage of exam.stages ?? []) {
      stageByName.set(stage.name, stage);
      await prisma.examStage.upsert({
        where: { examId_name: { examId: createdExam.id, name: stage.name } },
        update: {
          durationMinutes: stage.durationMinutes,
          totalQuestions: stage.totalQuestions,
          marksPerQuestion: stage.marksPerQuestion ?? 1,
          negativeMarking: stage.negativeMarking,
          sectionsJson: JSON.stringify(stage.sections),
        },
        create: {
          examId: createdExam.id,
          name: stage.name,
          durationMinutes: stage.durationMinutes,
          totalQuestions: stage.totalQuestions,
          marksPerQuestion: stage.marksPerQuestion ?? 1,
          negativeMarking: stage.negativeMarking,
          sectionsJson: JSON.stringify(stage.sections),
        },
      });
    }

    const questionIds: string[] = [];
    for (const q of exam.questions) {
      const topicId = q.topic ? topicByPath.get(q.topic) ?? null : null;
      const subjectId = subjectMap.get(q.subject) ?? null;
      const en = {
        stem: q.body,
        optionA: q.options[0],
        optionB: q.options[1],
        optionC: q.options[2],
        optionD: q.options[3],
        explanation: q.explanation,
      };

      // Idempotent on the normalised English stem so re-seeding never duplicates
      // rows. stemHash is what the bulk-import API also dedupes on.
      const stemHash = hashStem(en.stem);
      const existing = await prisma.question.findUnique({
        where: { stemHash },
        select: { id: true },
      });

      let questionId: string;
      if (existing) {
        questionId = existing.id;
        await prisma.question.update({
          where: { id: questionId },
          data: {
            examId: createdExam.id,
            subjectId,
            topicId,
            correctOption: q.correct,
            difficulty: q.difficulty ?? "MEDIUM",
            imageUrl: q.imageUrl ?? null,
            isActive: true,
          },
        });
        await prisma.questionText.update({
          where: { questionId_lang: { questionId, lang: "en" } },
          data: en,
        });
      } else {
        const created = await prisma.question.create({
          data: {
            examId: createdExam.id,
            subjectId,
            topicId,
            correctOption: q.correct,
            difficulty: q.difficulty ?? "MEDIUM",
            imageUrl: q.imageUrl ?? null,
            stemHash,
            texts: { create: { lang: "en", ...en } },
          },
        });
        questionId = created.id;
      }
      questionIds.push(questionId);
    }

    for (const test of exam.tests) {
      const stage = test.stage ? stageByName.get(test.stage) : undefined;
      if (test.stage && !stage) {
        throw new Error(
          `Test "${test.title}" references unknown stage "${test.stage}" in exam ${exam.slug}`
        );
      }

      // Inherit the stage's pattern exactly (duration, marks, negative marking);
      // never hardcode a negative-marking value here. Tests that reference a
      // stage use it directly; otherwise an exam's first stage is the pattern
      // default (WBPSC 0.25, WBSSC 0, RRB 1/3), falling back to the test value.
      const examStageDefault = (exam.stages ?? [])[0];
      const durationMinutes = stage
        ? stage.durationMinutes
        : test.durationMinutes ?? 60;
      const marksPerQuestion = stage?.marksPerQuestion ?? 1;
      const negativeMarking = stage
        ? stage.negativeMarking
        : examStageDefault
          ? examStageDefault.negativeMarking
          : test.negativeMarking ?? 0;

      const createdTest = await prisma.test.upsert({
        where: { id: `seed-${exam.slug}-${slugify(test.title)}` },
        update: {
          examId: createdExam.id,
          title: test.title,
          description: test.description,
          durationMinutes,
          marksPerQuestion,
          negativeMarking,
          published: true,
        },
        create: {
          id: `seed-${exam.slug}-${slugify(test.title)}`,
          examId: createdExam.id,
          title: test.title,
          description: test.description,
          durationMinutes,
          marksPerQuestion,
          negativeMarking,
          published: true,
        },
      });

      await prisma.testQuestion.deleteMany({ where: { testId: createdTest.id } });
      await prisma.testQuestion.createMany({
        data: test.questionIndexes.map((idx, order) => ({
          testId: createdTest.id,
          questionId: questionIds[idx],
          order,
        })),
      });
    }

    for (const note of exam.notes) {
      const slug = `${exam.slug}-${slugify(note.title)}`;
      await prisma.note.upsert({
        where: { slug },
        update: {
          examId: createdExam.id,
          subjectId: subjectMap.get(note.subject) ?? null,
          title: note.title,
          summary: note.summary,
          content: note.content,
          readMinutes: note.readMinutes,
        },
        create: {
          examId: createdExam.id,
          subjectId: subjectMap.get(note.subject) ?? null,
          slug,
          title: note.title,
          summary: note.summary,
          content: note.content,
          readMinutes: note.readMinutes,
        },
      });
    }

    console.log(
      `  ✓ ${exam.shortName}: ${exam.questions.length} questions, ${exam.tests.length} tests, ${exam.notes.length} notes, ${(exam.topics ?? []).length} topics, ${(exam.stages ?? []).length} stages`
    );
  }

  console.log("Top-up questions so each exam can fill its stage pattern...");
  // Demo-only: templated arithmetic questions so a fresh database can fill a full mock
  // pattern. Never in production - the real bank comes from the content pipeline.
  if (process.env.SEED_DEMO === "1") {
    await seedPatternFillers(prisma);
  } else {
    console.log("  (skipping pattern-filler questions; set SEED_DEMO=1 for demo data)");
  }

  console.log("Seeding current-affairs digests (upsert-only)...");
  if (process.env.SEED_DEMO === "1") {
    await seedCurrentAffairs(prisma);
  } else {
    console.log("  (skipping sample current-affairs digests; set SEED_DEMO=1 for demo data)");
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
