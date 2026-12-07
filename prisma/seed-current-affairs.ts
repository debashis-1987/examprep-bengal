import type { PrismaClient } from "@prisma/client";
import { hashStem } from "../src/lib/import";
import { slugify } from "../src/lib/utils";

export type SeedCaQuestion = {
  subject: string;
  body: string;
  options: [string, string, string, string];
  correct: "A" | "B" | "C" | "D";
  explanation: string;
  difficulty?: "EASY" | "MEDIUM" | "HARD";
};

export type SeedCaDigest = {
  examSlug: string;
  /** YYYY-MM-DD; used for the slug suffix and publishedAt. */
  date: string;
  title: string;
  summary: string;
  content: string;
  headlines: { date: string; title: string; summary?: string }[];
  questions: SeedCaQuestion[];
};

/**
 * Illustrative current-affairs digests. Dates are relative to the seed run so
 * the index always has a current month and a previous month to group by, and
 * the digest is always "fresh" whenever a demo database is created.
 */
function monthDate(monthsAgo: number, day: number): string {
  const now = new Date();
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, day));
  return d.toISOString().slice(0, 10);
}

export function buildCaDigests(): SeedCaDigest[] {
  const thisMonth = monthDate(0, Math.min(5, new Date().getUTCDate()));
  const lastMonth = monthDate(1, 20);

  return [
    {
      examSlug: "wbpsc-wbcs",
      date: thisMonth,
      title: "[SAMPLE] Current Affairs — West Bengal & National Round-up",
      summary:
        "Ten developments worth remembering this week: state schemes, appointments, economy and environment — plus five practice questions.",
      content: `## Why this matters
Current affairs carries steady marks in WBCS Prelims and the WBSSC general-awareness section. Read the headlines once, then test yourself with the linked questions on the right.

## Focus areas this week
- **West Bengal governance** — new state schemes and administrative appointments.
- **Economy** — RBI policy stance and inflation data.
- **Environment** — conservation and climate commitments.
- **Awards & sports** — national honours and recent results.`,
      headlines: [
        { date: thisMonth, title: "State launches skill-development scheme for youth", summary: "A new state programme targets employability with short vocational courses." },
        { date: thisMonth, title: "RBI holds repo rate steady at its latest policy review", summary: "The monetary policy committee kept the benchmark rate unchanged, citing inflation." },
        { date: thisMonth, title: "West Bengal tops eastern-zone renewable capacity addition", summary: "Solar installations drove most of the new capacity this quarter." },
        { date: thisMonth, title: "New Chief Secretary appointed for West Bengal", summary: "A senior IAS officer takes charge of the state administration." },
        { date: thisMonth, title: "India's retail inflation eases on lower food prices", summary: "Food inflation moderated, easing pressure on household budgets." },
        { date: thisMonth, title: "Sundarbans mangrove restoration project expanded", summary: "An expanded programme aims to protect embankments and biodiversity." },
        { date: thisMonth, title: "National award for Kolkata heritage conservation", summary: "A restoration project in north Kolkata received national recognition." },
        { date: thisMonth, title: "Metro network extension approved for the city", summary: "A new corridor is cleared to improve east-west connectivity." },
        { date: thisMonth, title: "India wins the latest bilateral cricket series", summary: "A closely fought series concluded with a deciding-match win." },
        { date: thisMonth, title: "Digital public infrastructure push for small businesses", summary: "New rails aim to lower the cost of digital payments for MSMEs." },
      ],
      questions: [
        {
          subject: "General Studies",
          body: "Which institution announces India's benchmark repo rate?",
          options: ["Ministry of Finance", "Reserve Bank of India", "SEBI", "NITI Aayog"],
          correct: "B",
          explanation: "The Monetary Policy Committee of the Reserve Bank of India sets the repo rate.",
          difficulty: "EASY",
        },
        {
          subject: "General Studies",
          body: "The Sundarbans is best known for which type of ecosystem?",
          options: ["Mangrove forests", "Desert dunes", "Alpine meadows", "Coral reefs"],
          correct: "A",
          explanation: "The Sundarbans is the world's largest mangrove forest, shared by India and Bangladesh.",
          difficulty: "EASY",
        },
        {
          subject: "General Studies",
          body: "IAS officers are recruited by which body?",
          options: ["State Public Service Commission", "Union Public Service Commission", "Staff Selection Commission", "NITI Aayog"],
          correct: "B",
          explanation: "The UPSC conducts the Civil Services Examination for IAS, IPS and other central services.",
          difficulty: "MEDIUM",
        },
        {
          subject: "General Studies",
          body: "Retail inflation in India is primarily measured by which index?",
          options: ["WPI", "CPI", "IIP", "GDP deflator"],
          correct: "B",
          explanation: "The Consumer Price Index (CPI) is the headline measure of retail inflation.",
          difficulty: "MEDIUM",
        },
        {
          subject: "General Studies",
          body: "Which state is home to the Sundarbans delta in India?",
          options: ["Odisha", "West Bengal", "Assam", "Bihar"],
          correct: "B",
          explanation: "The Indian part of the Sundarbans lies in the South 24 Parganas district of West Bengal.",
          difficulty: "EASY",
        },
      ],
    },
    {
      examSlug: "wbssc-ssc",
      date: lastMonth,
      title: "[SAMPLE] Current Affairs — Monthly Revision Digest",
      summary:
        "A compact revision set for SSC-style general awareness: economy, science, appointments and sports from the past month.",
      content: `## How to revise
Skim the headlines, note the names and numbers, then attempt the five linked questions. Revisit this digest a day before the exam.

## Themes
- Banking and economy
- Science and technology
- Sports and awards`,
      headlines: [
        { date: lastMonth, title: "Banking sector reports improved credit growth", summary: "Credit offtake rose across retail and MSME segments." },
        { date: lastMonth, title: "New satellite launched for weather monitoring", summary: "The mission improves short-range forecasting." },
        { date: lastMonth, title: "India signs trade pact to boost exports", summary: "The agreement lowers tariffs on key goods." },
        { date: lastMonth, title: "National science award announced", summary: "Researchers were honoured for work in materials science." },
        { date: lastMonth, title: "Metro rail ridership hits a new high", summary: "Daily passenger numbers crossed a fresh milestone." },
        { date: lastMonth, title: "Sports: national team retains the trophy", summary: "A dominant final secured the title." },
        { date: lastMonth, title: "Digital payments cross a new milestone", summary: "UPI volumes continued their steady rise." },
        { date: lastMonth, title: "New tiger reserve notified", summary: "The reserve strengthens big-cat conservation." },
        { date: lastMonth, title: "Skill mission expands to more districts", summary: "Training capacity is set to grow substantially." },
        { date: lastMonth, title: "Health mission reports improved outcomes", summary: "Immunisation coverage improved in rural districts." },
      ],
      questions: [
        {
          subject: "General Knowledge",
          body: "Which organisation issues currency notes in India?",
          options: ["SEBI", "Reserve Bank of India", "Ministry of Finance", "SBI"],
          correct: "B",
          explanation: "The RBI issues currency notes (except one-rupee notes, issued by the Government).",
          difficulty: "EASY",
        },
        {
          subject: "General Knowledge",
          body: "UPI is operated by which organisation?",
          options: ["NPCI", "RBI", "SEBI", "IRDAI"],
          correct: "A",
          explanation: "The National Payments Corporation of India (NPCI) operates the UPI platform.",
          difficulty: "MEDIUM",
        },
        {
          subject: "General Knowledge",
          body: "Which body conducts the Civil Services Examination in India?",
          options: ["SSC", "UPSC", "State PSC", "NITI Aayog"],
          correct: "B",
          explanation: "The Union Public Service Commission (UPSC) conducts the CSE.",
          difficulty: "EASY",
        },
        {
          subject: "General Knowledge",
          body: "A 'tiger reserve' is primarily meant to protect which species?",
          options: ["Elephants", "Tigers and their habitat", "Migratory birds", "Marine life"],
          correct: "B",
          explanation: "Tiger reserves conserve tigers and the broader ecosystem they depend on.",
          difficulty: "EASY",
        },
        {
          subject: "General Knowledge",
          body: "Which index commonly measures wholesale price changes in India?",
          options: ["CPI", "WPI", "IIP", "HDI"],
          correct: "B",
          explanation: "The Wholesale Price Index (WPI) tracks price changes at the wholesale level.",
          difficulty: "MEDIUM",
        },
      ],
    },
  ];
}

/**
 * Upsert the illustrative current-affairs digests and their linked questions.
 * Idempotent: digests key on their slug, questions on their normalised stem.
 */
export async function seedCurrentAffairs(prisma: PrismaClient) {
  const digests = buildCaDigests();

  for (const digest of digests) {
    const exam = await prisma.exam.findUnique({ where: { slug: digest.examSlug } });
    if (!exam) continue;

    const slug = `ca-${digest.date}-${slugify(digest.title).slice(0, 40)}`;
    const subject = await prisma.subject.findFirst({
      where: { examId: exam.id, name: digest.questions[0]?.subject },
    });
    const publishedAt = new Date(`${digest.date}T06:00:00.000Z`);

    const note = await prisma.note.upsert({
      where: { slug },
      update: {
        examId: exam.id,
        subjectId: subject?.id ?? null,
        title: digest.title,
        summary: digest.summary,
        content: digest.content,
        kind: "CA_DIGEST",
        headlinesJson: JSON.stringify(digest.headlines),
        publishedAt,
      },
      create: {
        examId: exam.id,
        subjectId: subject?.id ?? null,
        slug,
        title: digest.title,
        summary: digest.summary,
        content: digest.content,
        readMinutes: 4,
        kind: "CA_DIGEST",
        headlinesJson: JSON.stringify(digest.headlines),
        publishedAt,
      },
    });

    let linked = 0;
    for (const q of digest.questions) {
      const subjectRow = await prisma.subject.findFirst({
        where: { examId: exam.id, name: q.subject },
      });
      const en = {
        stem: q.body,
        optionA: q.options[0],
        optionB: q.options[1],
        optionC: q.options[2],
        optionD: q.options[3],
        explanation: q.explanation,
      };
      const stemHash = hashStem(en.stem);
      const existing = await prisma.question.findUnique({ where: { stemHash }, select: { id: true } });

      let questionId: string;
      if (existing) {
        questionId = existing.id;
        await prisma.question.update({
          where: { id: questionId },
          data: {
            examId: exam.id,
            subjectId: subjectRow?.id ?? null,
            correctOption: q.correct,
            difficulty: q.difficulty ?? "MEDIUM",
            caDigestId: note.id,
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
            examId: exam.id,
            subjectId: subjectRow?.id ?? null,
            correctOption: q.correct,
            difficulty: q.difficulty ?? "MEDIUM",
            stemHash,
            caDigestId: note.id,
            texts: { create: { lang: "en", ...en } },
          },
        });
        questionId = created.id;
      }
      if (questionId) linked++;
    }

    console.log(`  ✓ CA digest ${slug}: ${digest.headlines.length} headlines, ${linked} questions`);
  }
}
