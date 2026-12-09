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
import { parseDigest, type PreparedDigest } from "@/lib/import-digest";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_QUESTIONS = 500;

type AuthResult =
  | { ok: true }
  | { ok: false; status: number; error: string };

function authorise(request: Request): AuthResult {
  const configured = process.env.IMPORT_TOKEN;
  if (!configured) {
    return { ok: false, status: 503, error: "IMPORT_TOKEN is not configured on the server" };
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

  // Ops hook: content changed by SQL (an exam hidden, a note fixed) needs the data cache
  // dropped, and there is no admin UI for that. Same bearer token as the import.
  if ((body as { revalidate?: unknown } | null)?.revalidate === true) {
    revalidateTag("exams", { expire: 0 });
    revalidateTag("notes", { expire: 0 });
    return NextResponse.json({ revalidated: ["exams", "notes"] });
  }

  const rawQuestions = (body as { questions?: unknown } | null)?.questions;
  const hasDigest = (body as { digest?: unknown } | null)?.digest !== undefined;
  // A digest can travel alone; questions are required only when there is no digest.
  const questions = rawQuestions === undefined && hasDigest ? [] : rawQuestions;
  if (!Array.isArray(questions)) {
    return NextResponse.json(
      { error: 'Body must be {"questions": [...]} (and/or a "digest" object)' },
      { status: 400 }
    );
  }
  if (questions.length > MAX_QUESTIONS) {
    return NextResponse.json(
      { error: `At most ${MAX_QUESTIONS} questions per call` },
      { status: 400 }
    );
  }
  if (questions.length === 0 && (body as { digest?: unknown } | null)?.digest === undefined) {
    return NextResponse.json({ inserted: 0, skipped: [], errors: [] });
  }

  const examSlugs = new Set<string>();
  for (const raw of questions) {
    const slug = (raw as { examSlug?: unknown } | null)?.examSlug;
    if (typeof slug === "string" && slug.trim()) examSlugs.add(slug.trim());
  }
  // A digest can be the only row in a batch, or target a different exam than its questions.
  const bodyDigestSlug = (body as { digest?: { examSlug?: unknown } } | null)?.digest?.examSlug;
  if (typeof bodyDigestSlug === "string" && bodyDigestSlug.trim()) {
    examSlugs.add(bodyDigestSlug.trim());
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

  // Optional current-affairs digest travelling with the questions. Validated first: the
  // batch is all-or-nothing, so a broken digest must not leave questions behind.
  const digestRaw = (body as { digest?: unknown } | null)?.digest;
  let digest: PreparedDigest | null = null;
  if (digestRaw !== undefined && digestRaw !== null) {
    const parsed = parseDigest(digestRaw, examBySlug);
    if (!parsed.ok) {
      return NextResponse.json(
        { error: "Invalid digest", problems: parsed.problems },
        { status: 400 }
      );
    }
    digest = parsed.digest;
  }

  if (digest) {
    // A slug collision with an editorial note would silently rewrite it (titles, body and kind).
    const clash = await prisma.note.findUnique({ where: { slug: digest.slug }, select: { kind: true } });
    if (clash && clash.kind !== "CA_DIGEST") {
      return NextResponse.json(
        { error: "Invalid digest", problems: [`slug "${digest.slug}" already belongs to a ${clash.kind} note`] },
        { status: 400 }
      );
    }
  }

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

    let caDigestSlug: string | null = null;
    if (
      item.caDigestSlug !== undefined &&
      item.caDigestSlug !== null &&
      item.caDigestSlug !== ""
    ) {
      if (typeof item.caDigestSlug !== "string") {
        errors.push({ index, reason: "caDigestSlug must be a string" });
        return;
      }
      const slug = item.caDigestSlug.trim();
      if (slug) caDigestSlug = slug;
    }

    prepared.push({
      index,
      examId,
      subjectId,
      topicId,
      difficulty,
      correctOption: correct,
      imageUrl: image.url,
      sourceRef,
      caDigestSlug,
      en: en.text,
      bn,
      stemHash: hashStem(en.text.stem),
    });
  });

  // A referenced digest must already exist, or be the one created by this same call.
  const digestSlugs = [...new Set(prepared.map((p) => p.caDigestSlug).filter((s): s is string => !!s))];
  if (digestSlugs.length > 0) {
    const known = await prisma.note.findMany({
      where: { slug: { in: digestSlugs }, kind: "CA_DIGEST" },
      select: { slug: true },
    });
    const knownSlugs = new Set(known.map((n) => n.slug));
    if (digest) knownSlugs.add(digest.slug);
    for (const slug of digestSlugs) {
      if (knownSlugs.has(slug)) continue;
      for (const p of prepared) {
        if (p.caDigestSlug === slug) {
          errors.push({ index: p.index, reason: `unknown caDigestSlug "${slug}"` });
        }
      }
    }
  }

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
  const duplicateLinks: { index: number; stemHash: string; caDigestSlug: string }[] = [];
  const alreadyLinked: ImportIssue[] = [];
  for (const p of prepared) {
    if (seen.has(p.stemHash)) {
      skipped.push({ index: p.index, reason: "duplicate stem" });
      if (p.caDigestSlug) {
        duplicateLinks.push({ index: p.index, stemHash: p.stemHash, caDigestSlug: p.caDigestSlug });
      }
      continue;
    }
    seen.add(p.stemHash);
    toInsert.push(p);
  }

  const noteIdBySlug = new Map<string, string>();
  let digestId: string | null = null;

  if (toInsert.length > 0 || digest) {
    await prisma.$transaction(
      async (tx) => {
        if (digest) {
          const headlinesJson = JSON.stringify(
            digest.headlines.map((h) => ({
              date: h.date ?? undefined,
              title: h.title,
              titleBn: h.titleBn ?? undefined,
              summary: h.summary ?? undefined,
              summaryBn: h.summaryBn ?? undefined,
              url: h.url,
              source: h.source ?? undefined,
            }))
          );
          const shared = {
            examId: digest.examId,
            title: digest.title,
            titleBn: digest.titleBn,
            summary: digest.summary,
            summaryBn: digest.summaryBn,
            content: digest.content,
            contentBn: digest.contentBn,
            readMinutes: digest.readMinutes,
            kind: "CA_DIGEST" as const,
            headlinesJson,
            publishedAt: digest.publishedAt ?? new Date(),
          };
          const note = await tx.note.upsert({
            where: { slug: digest.slug },
            update: shared,
            create: { ...shared, slug: digest.slug, subjectId: null },
          });
          digestId = note.id;
          noteIdBySlug.set(note.slug, note.id);
        }

        if (digestSlugs.length > 0) {
          const rows = await tx.note.findMany({
            where: { slug: { in: digestSlugs } },
            select: { id: true, slug: true },
          });
          for (const row of rows) noteIdBySlug.set(row.slug, row.id);
        }

        for (const p of toInsert) {
          const caDigestId = p.caDigestSlug ? noteIdBySlug.get(p.caDigestSlug) ?? null : null;
          await tx.question.create({
            data: {
              examId: p.examId,
              subjectId: p.subjectId,
              topicId: p.topicId,
              correctOption: p.correctOption,
              difficulty: p.difficulty,
              imageUrl: p.imageUrl,
              sourceRef: p.sourceRef,
              caDigestId,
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
          });
        }

        // A question that already existed is re-linked rather than re-created, so a
        // digest re-published later still shows its quiz. A question another digest already
        // owns is left alone: moving it would empty that digest without a trace.
        for (const link of duplicateLinks) {
          const noteId = noteIdBySlug.get(link.caDigestSlug);
          if (!noteId) continue;
          const moved = await tx.question.updateMany({
            where: { stemHash: link.stemHash, caDigestId: null },
            data: { caDigestId: noteId },
          });
          if (moved.count === 0) {
            alreadyLinked.push({ index: link.index, reason: "question is linked to another digest" });
          }
        }
      },
      { timeout: 30000 }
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

  if (toInsert.length > 0 || digest) revalidateTag("exams", { expire: 0 });

  return NextResponse.json({
    inserted: toInsert.length,
    skipped: [...skipped, ...alreadyLinked],
    errors: [],
    digest: digest ? { slug: digest.slug, id: digestId } : null,
  });
}
