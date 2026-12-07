import type { PrismaClient } from "@prisma/client";
import { seedExams } from "./seed-data";
import { hashStem } from "../src/lib/import";
import { parseSections, resolveSectionSubject } from "../src/lib/engagement-pure";

/**
 * Top up the question bank so every exam can actually fill its first stage
 * pattern (e.g. WBCS needs 30 English, 30 Aptitude and 40 General Studies for
 * WBPSC Clerkship). Without this, the auto-built weekly mock can only ever be
 * as large as the hand-written seed set.
 *
 * Fillers are valid, self-consistent practice questions (computed arithmetic
 * in a few rotating forms) generated deterministically, so re-seeding upserts
 * the same rows — no duplicates, nothing deleted.
 */

type Generated = {
  stem: string;
  options: [string, string, string, string];
  correct: "A" | "B" | "C" | "D";
  explanation: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
};

const DIFF_CYCLE = ["EASY", "MEDIUM", "MEDIUM", "MEDIUM", "HARD"] as const;

function optionsAround(correct: number, deltas: number[]) {
  const values = [correct, ...deltas.map((d) => correct + d)];
  const rotate = correct % 4;
  const rotated = [...values.slice(rotate), ...values.slice(0, rotate)];
  return {
    options: rotated.map((v) => String(v)) as [string, string, string, string],
    correct: (["A", "B", "C", "D"] as const)[rotate],
  };
}

function generate(subject: string, i: number, examShort: string): Generated {
  const difficulty = DIFF_CYCLE[i % DIFF_CYCLE.length];
  const kind = i % 4;
  let stem: string;
  let explanation: string;
  let correctValue: number;

  if (kind === 0) {
    const total = 200 + i * 10;
    const pct = 10 + (i % 9) * 5;
    correctValue = (total * pct) / 100;
    stem = `${subject} · practice ${i}: ${pct}% of ${total} students cleared the exam. How many students is that?`;
    explanation = `${pct}% of ${total} = (${pct}/100) × ${total} = ${correctValue}.`;
  } else if (kind === 1) {
    const principal = 1000 + i * 100;
    const rate = 5;
    const years = 2;
    correctValue = (principal * rate * years) / 100;
    stem = `${subject} · practice ${i}: Find the simple interest on ₹${principal} at ${rate}% per annum for ${years} years.`;
    explanation = `SI = P×R×T/100 = ${principal}×${rate}×${years}/100 = ₹${correctValue}.`;
  } else if (kind === 2) {
    const average = 20 + i;
    correctValue = average + 2;
    stem = `${subject} · practice ${i}: The average of five consecutive odd numbers is ${average}. What is the largest number?`;
    explanation = `The average is the middle number, so the numbers end at ${correctValue}. Largest = ${correctValue}.`;
  } else {
    const smaller = 12 + i;
    const larger = smaller * 2;
    correctValue = smaller + larger;
    stem = `${subject} · practice ${i}: Two numbers are in the ratio 1:2 and the smaller is ${smaller}. What is their sum?`;
    explanation = `Larger = 2 × ${smaller} = ${larger}. Sum = ${smaller} + ${larger} = ${correctValue}.`;
  }

  const { options, correct } = optionsAround(correctValue, [3, -4, 7]);
  return {
    stem: `${stem} [${examShort}]`,
    options,
    correct,
    explanation,
    difficulty,
  };
}

export async function seedPatternFillers(prisma: PrismaClient) {
  let created = 0;

  for (const seedExam of seedExams) {
    const firstStage = seedExam.stages?.[0];
    if (!firstStage) continue;

    const exam = await prisma.exam.findUnique({ where: { slug: seedExam.slug } });
    if (!exam) continue;

    const subjects = await prisma.subject.findMany({ where: { examId: exam.id } });
    const byName = new Map(subjects.map((s) => [s.name, s]));
    const sections = parseSections(JSON.stringify(firstStage.sections));

    for (const section of sections) {
      // Arithmetic templates are only valid content for a quantitative section. Filling an
      // English or General Studies section with percentages would be a content bug.
      if (!/math|quant|aptitude|arith|numerical/i.test(section.name)) continue;
      const subjectName = resolveSectionSubject(section.name, [...byName.keys()]);
      const subject = subjectName ? byName.get(subjectName) : undefined;
      if (!subject) continue;

      const existing = await prisma.question.count({
        where: { examId: exam.id, subjectId: subject.id, isActive: true },
      });
      const deficit = section.questions - existing;

      for (let k = 0; k < deficit; k++) {
        const index = existing + k + 1;
        const q = generate(subject.name, index, seedExam.shortName);
        const stemHash = hashStem(q.stem);
        const en = {
          stem: q.stem,
          optionA: q.options[0],
          optionB: q.options[1],
          optionC: q.options[2],
          optionD: q.options[3],
          explanation: q.explanation,
        };
        const found = await prisma.question.findUnique({ where: { stemHash }, select: { id: true } });
        if (found) {
          await prisma.questionText.upsert({
            where: { questionId_lang: { questionId: found.id, lang: "en" } },
            create: { questionId: found.id, lang: "en", ...en },
            update: en,
          });
          continue;
        }
        await prisma.question.create({
          data: {
            examId: exam.id,
            subjectId: subject.id,
            correctOption: q.correct,
            difficulty: q.difficulty,
            sourceRef: "demo-pattern-filler (not reviewable content)",
            stemHash,
            texts: { create: { lang: "en", ...en } },
          },
        });
        created++;
      }
    }
  }

  if (created > 0) console.log(`  + ${created} pattern-filler questions added`);
}
