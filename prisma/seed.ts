import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { seedExams } from "./seed-data";
import { slugify } from "../src/lib/utils";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  await prisma.answer.deleteMany();
  await prisma.testAttempt.deleteMany();
  await prisma.testQuestion.deleteMany();
  await prisma.bookmark.deleteMany();
  await prisma.test.deleteMany();
  await prisma.note.deleteMany();
  await prisma.questionText.deleteMany();
  await prisma.question.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.exam.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();

  const adminPassword = await bcrypt.hash("admin1234", 10);
  const studentPassword = await bcrypt.hash("student1234", 10);

  await prisma.user.create({
    data: {
      email: "admin@examprep.in",
      name: "Admin",
      passwordHash: adminPassword,
      role: "ADMIN",
    },
  });

  await prisma.user.create({
    data: {
      email: "student@examprep.in",
      name: "Demo Student",
      passwordHash: studentPassword,
      role: "STUDENT",
    },
  });

  for (const exam of seedExams) {
    const createdExam = await prisma.exam.create({
      data: {
        slug: exam.slug,
        name: exam.name,
        shortName: exam.shortName,
        category: exam.category,
        description: exam.description,
        accent: exam.accent,
      },
    });

    const subjectMap = new Map<string, string>();
    for (const subjectName of exam.subjects) {
      const subject = await prisma.subject.create({
        data: { examId: createdExam.id, name: subjectName },
      });
      subjectMap.set(subjectName, subject.id);
    }

    const questionIds: string[] = [];
    for (const q of exam.questions) {
      const created = await prisma.question.create({
        data: {
          examId: createdExam.id,
          subjectId: subjectMap.get(q.subject) ?? null,
          correctOption: q.correct,
          difficulty: q.difficulty ?? "MEDIUM",
          texts: {
            create: {
              lang: "en",
              stem: q.body,
              optionA: q.options[0],
              optionB: q.options[1],
              optionC: q.options[2],
              optionD: q.options[3],
              explanation: q.explanation,
            },
          },
        },
      });
      questionIds.push(created.id);
    }

    for (const test of exam.tests) {
      const createdTest = await prisma.test.create({
        data: {
          examId: createdExam.id,
          title: test.title,
          description: test.description,
          durationMinutes: test.durationMinutes,
          marksPerQuestion: 1,
          negativeMarking: 0.25,
          published: true,
        },
      });

      await prisma.testQuestion.createMany({
        data: test.questionIndexes.map((idx, order) => ({
          testId: createdTest.id,
          questionId: questionIds[idx],
          order,
        })),
      });
    }

    for (const note of exam.notes) {
      await prisma.note.create({
        data: {
          examId: createdExam.id,
          subjectId: subjectMap.get(note.subject) ?? null,
          slug: `${exam.slug}-${slugify(note.title)}`,
          title: note.title,
          summary: note.summary,
          content: note.content,
          readMinutes: note.readMinutes,
        },
      });
    }

    console.log(
      `  ✓ ${exam.shortName}: ${exam.questions.length} questions, ${exam.tests.length} tests, ${exam.notes.length} notes`
    );
  }

  console.log("Seed complete.");
  console.log("  Admin  → admin@examprep.in / admin1234");
  console.log("  Student → student@examprep.in / student1234");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
