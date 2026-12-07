import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  correctOption,
  hashStem,
  parseDifficulty,
  parseImageUrl,
  parseTextBlock,
  type ImportIssue,
  type PreparedQuestion,
} from "@/lib/import";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_QUESTIONS = 500;

type AuthResult =
  | { ok: true }
  | { ok: false; status: number; error: string };

function authorise(request: Request): AuthResult {
  const configured = process.env.IMPORT_TOKEN;
  if (!configured) {
    return { ok: false, status: 500, error: "IMPORT_TOKEN is not configured on the server" };
  }

  const header = (request.headers.get("authorization") ?? "").trim();
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) {
    return { ok: false, status: 401, error: "Missing Authorization: Bearer <token>" };
  }

  const provided = Buffer.from(match[1]);
  const expected = Buffer.from(configured);
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return { ok: false, status: 401, error: "Invalid import token" };
  }

  return { ok: true };
}

export async function POST(request: Request) {
  const auth = authorise(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be valid JSON" }, { status: 400 });
  }

  const questions = (body as { questions?: unknown } | null)?.questions;
  if (!Array.isArray(questions)) {
    return NextResponse.json(
      { error: 'Body must be {"questions": [...]}' },
      { status: 400 }
    );
  }
  if (questions.length > MAX_QUESTIONS) {
    return NextResponse.json(
      { error: `At most ${MAX_QUESTIONS} questions per call` },
      { status: 400 }
    );
  }
  if (questions.length === 0) {
    return NextResponse.json({ inserted: 0, skipped: [], errors: [] });
  }

  const examSlugs = new Set<string>();
  for (const raw of questions) {
    const slug = (raw as { examSlug?: unknown } | null)?.examSlug;
    if (typeof slug === "string" && slug.trim()) examSlugs.add(slug.trim());
  }

  const exams = await prisma.exam.findMany({
    where: { slug: { in: [...examSlugs] } },
    select: { id: true, slug: true },
  });
  const examBySlug = new Map(exams.map((e) => [e.slug, e.id]));
  const examIds = exams.map((e) => e.id);

  const [subjects, topics] = await Promise.all([
    prisma.subject.findMany({
      where: { examId: { in: examIds } },
      select: { id: true, examId: true, name: true },
    }),
    prisma.topic.findMany({
      where: { examId: { in: examIds } },
      select: { id: true, examId: true, path: true },
    }),
  ]);

  const subjectByKey = new Map(subjects.map((s) => [`${s.examId}::${s.name}`, s.id]));
  const topicByKey = new Map(topics.map((t) => [`${t.examId}::${t.path}`, t.id]));

  const errors: ImportIssue[] = [];
  const prepared: PreparedQuestion[] = [];

  questions.forEach((raw, index) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      errors.push({ index, reason: "question must be an object" });
      return;
    }
    const item = raw as Record<string, unknown>;

    const examSlug = typeof item.examSlug === "string" ? item.examSlug.trim() : "";
    if (!examSlug) {
      errors.push({ index, reason: "examSlug is required" });
      return;
    }
    const examId = examBySlug.get(examSlug);
    if (!examId) {
      errors.push({ index, reason: `unknown examSlug "${examSlug}"` });
      return;
    }

    let subjectId: string | null = null;
    if (item.subjectName !== undefined && item.subjectName !== null && item.subjectName !== "") {
      if (typeof item.subjectName !== "string") {
        errors.push({ index, reason: "subjectName must be a string" });
        return;
      }
      const name = item.subjectName.trim();
      if (name) {
        const found = subjectByKey.get(`${examId}::${name}`);
        if (!found) {
          errors.push({ index, reason: `unknown subjectName "${name}" for exam "${examSlug}"` });
          return;
        }
        subjectId = found;
      }
    }

    let topicId: string | null = null;
    if (item.topicPath !== undefined && item.topicPath !== null && item.topicPath !== "") {
      if (typeof item.topicPath !== "string") {
        errors.push({ index, reason: "topicPath must be a string" });
        return;
      }
      const path = item.topicPath.trim();
      if (path) {
        const found = topicByKey.get(`${examId}::${path}`);
        if (!found) {
          errors.push({ index, reason: `unknown topicPath "${path}" for exam "${examSlug}"` });
          return;
        }
        topicId = found;
      }
    }

    const correct = correctOption(item.correct);
    if (!correct) {
      errors.push({ index, reason: "correct must be an integer 0–3" });
      return;
    }

    const difficulty = parseDifficulty(item.difficulty);
    if (!difficulty) {
      errors.push({ index, reason: "difficulty must be EASY, MEDIUM or HARD" });
      return;
    }

    const en = parseTextBlock(item.en, "en");
    if (!en.ok) {
      errors.push({ index, reason: en.reason });
      return;
    }

    let bn: PreparedQuestion["bn"] = null;
    if (item.bn !== undefined && item.bn !== null) {
      const parsed = parseTextBlock(item.bn, "bn");
      if (!parsed.ok) {
        errors.push({ index, reason: parsed.reason });
        return;
      }
      bn = parsed.text;
    }

    const image = parseImageUrl(item.imageUrl);
    if (!image.ok) {
      errors.push({ index, reason: image.reason });
      return;
    }

    if (item.sourceRef !== undefined && item.sourceRef !== null && typeof item.sourceRef !== "string") {
      errors.push({ index, reason: "sourceRef must be a string" });
      return;
    }
    const sourceRef =
      typeof item.sourceRef === "string" && item.sourceRef.trim() ? item.sourceRef.trim() : null;

    prepared.push({
      index,
      examId,
      subjectId,
      topicId,
      difficulty,
      correctOption: correct,
      imageUrl: image.url,
      sourceRef,
      en: en.text,
      bn,
      stemHash: hashStem(en.text.stem),
    });
  });

  // All-or-nothing: a batch with any invalid item writes nothing.
  if (errors.length > 0) {
    return NextResponse.json({ inserted: 0, skipped: [], errors }, { status: 207 });
  }

  const hashes = [...new Set(prepared.map((p) => p.stemHash))];
  const existing = await prisma.question.findMany({
    where: { stemHash: { in: hashes } },
    select: { stemHash: true },
  });
  const seen = new Set(existing.map((q) => q.stemHash as string));

  const skipped: ImportIssue[] = [];
  const toInsert: PreparedQuestion[] = [];
  for (const p of prepared) {
    if (seen.has(p.stemHash)) {
      skipped.push({ index: p.index, reason: "duplicate stem" });
      continue;
    }
    seen.add(p.stemHash);
    toInsert.push(p);
  }

  if (toInsert.length > 0) {
    await prisma.$transaction(
      toInsert.map((p) =>
        prisma.question.create({
          data: {
            examId: p.examId,
            subjectId: p.subjectId,
            topicId: p.topicId,
            correctOption: p.correctOption,
            difficulty: p.difficulty,
            imageUrl: p.imageUrl,
            sourceRef: p.sourceRef,
            stemHash: p.stemHash,
            texts: {
              create: [
                {
                  lang: "en",
                  stem: p.en.stem,
                  optionA: p.en.options[0],
                  optionB: p.en.options[1],
                  optionC: p.en.options[2],
                  optionD: p.en.options[3],
                  explanation: p.en.explanation,
                },
                ...(p.bn
                  ? [
                      {
                        lang: "bn",
                        stem: p.bn.stem,
                        optionA: p.bn.options[0],
                        optionB: p.bn.options[1],
                        optionC: p.bn.options[2],
                        optionD: p.bn.options[3],
                        explanation: p.bn.explanation,
                      },
                    ]
                  : []),
              ],
            },
          },
        })
      )
    );
  }

  await prisma.importBatch.create({
    data: {
      tokenLabel: process.env.IMPORT_TOKEN_LABEL?.trim() || "default",
      total: questions.length,
      inserted: toInsert.length,
      skipped: skipped.length,
    },
  });

  if (toInsert.length > 0) revalidateTag("exams");

  return NextResponse.json({ inserted: toInsert.length, skipped, errors: [] });
}
