import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { revalidateTag } from "next/cache";
import { pingIndexNow } from "@/lib/indexnow";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The import API caps one call so a bad payload cannot lock a transaction for minutes. */
const MAX_NOTES = 40;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const BENGALI = /[\u0980-\u09FF]/;

type AuthResult = { ok: true } | { ok: false; status: number; error: string };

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

type PreparedNote = {
  examId: string;
  subjectId: string | null;
  slug: string;
  title: string;
  titleBn: string | null;
  summary: string;
  summaryBn: string | null;
  content: string;
  contentBn: string | null;
  readMinutes: number;
};

/**
 * POST /api/admin/notes — create or update editorial study notes (kind NOTE).
 *
 * Body: { notes: [{ examSlug, subjectName?, slug, title, titleBn?, summary, summaryBn?,
 *                   content, contentBn?, readMinutes? }] }
 *
 * Deliberately separate from /api/admin/import: that route is all-or-nothing for questions and a
 * digest, and a note payload must never be able to reject a 500-question batch. Upsert by slug, so
 * re-running a note is safe. A slug owned by a CA_DIGEST is refused — the digest body is generated
 * by another pipeline and would be overwritten silently.
 *
 * Every note must carry a source link inside its markdown (a `## Sources` section with http(s)
 * URLs); a note with no citation is rejected, the same rule the question bank uses.
 */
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

  const rawNotes = (body as { notes?: unknown } | null)?.notes;
  if (!Array.isArray(rawNotes) || rawNotes.length === 0) {
    return NextResponse.json({ error: "notes must be a non-empty array" }, { status: 400 });
  }
  if (rawNotes.length > MAX_NOTES) {
    return NextResponse.json({ error: `at most ${MAX_NOTES} notes per call` }, { status: 400 });
  }

  const [exams, subjects] = await Promise.all([
    prisma.exam.findMany({ where: { isActive: true }, select: { id: true, slug: true } }),
    prisma.subject.findMany({ select: { id: true, examId: true, name: true } }),
  ]);
  const examBySlug = new Map(exams.map((e) => [e.slug, e.id]));
  const subjectByKey = new Map(subjects.map((s) => [`${s.examId}::${s.name}`, s.id]));

  const errors: Array<{ index: number; reason: string }> = [];
  const prepared: PreparedNote[] = [];

  rawNotes.forEach((raw, index) => {
    if (!raw || typeof raw !== "object") {
      errors.push({ index, reason: "note must be an object" });
      return;
    }
    const item = raw as Record<string, unknown>;
    const str = (key: string) => (typeof item[key] === "string" ? (item[key] as string).trim() : "");

    const examSlug = str("examSlug");
    const examId = examBySlug.get(examSlug);
    if (!examId) {
      errors.push({ index, reason: `unknown or inactive examSlug "${examSlug}"` });
      return;
    }

    const slug = str("slug");
    if (!SLUG.test(slug) || slug.length > 90) {
      errors.push({ index, reason: `slug must be lowercase-hyphenated, got "${slug}"` });
      return;
    }

    const title = str("title");
    if (title.length < 6 || title.length > 120) {
      errors.push({ index, reason: "title must be 6–120 characters" });
      return;
    }
    const summary = str("summary");
    if (summary.length < 40 || summary.length > 400) {
      errors.push({ index, reason: "summary must be 40–400 characters" });
      return;
    }
    const content = str("content");
    if (content.length < 600) {
      errors.push({ index, reason: "content must be at least 600 characters of markdown" });
      return;
    }
    if (!/https?:\/\//.test(content)) {
      errors.push({ index, reason: "content must cite at least one http(s) source URL" });
      return;
    }

    let subjectId: string | null = null;
    const subjectName = str("subjectName");
    if (subjectName) {
      const found = subjectByKey.get(`${examId}::${subjectName}`);
      if (!found) {
        errors.push({ index, reason: `unknown subjectName "${subjectName}" for exam "${examSlug}"` });
        return;
      }
      subjectId = found;
    }

    const titleBn = str("titleBn") || null;
    const summaryBn = str("summaryBn") || null;
    const contentBn = str("contentBn") || null;
    // Same rule as the question import: a Bengali field that is not Bengali is a bug upstream,
    // and it renders in the wrong font on the site.
    for (const [name, value] of [
      ["titleBn", titleBn],
      ["summaryBn", summaryBn],
      ["contentBn", contentBn],
    ] as const) {
      if (value && !BENGALI.test(value)) {
        errors.push({ index, reason: `${name} must contain Bengali script` });
        return;
      }
    }
    if (contentBn && contentBn.length < 500) {
      errors.push({ index, reason: "contentBn must be at least 500 characters" });
      return;
    }

    const readMinutes = Math.max(2, Math.min(40, Math.round(content.split(/\s+/).length / 180) || 5));

    prepared.push({
      examId,
      subjectId,
      slug,
      title,
      titleBn,
      summary,
      summaryBn,
      content,
      contentBn,
      readMinutes,
    });
  });

  if (errors.length > 0) {
    return NextResponse.json({ inserted: 0, updated: 0, errors }, { status: 400 });
  }

  // A slug that already belongs to a digest is not ours to rewrite.
  const clashes = await prisma.note.findMany({
    where: { slug: { in: prepared.map((p) => p.slug) } },
    select: { slug: true, kind: true },
  });
  const locked = clashes.filter((c) => c.kind !== "NOTE").map((c) => c.slug);
  if (locked.length > 0) {
    return NextResponse.json(
      { inserted: 0, updated: 0, errors: locked.map((slug) => ({ index: -1, reason: `slug "${slug}" belongs to a digest` })) },
      { status: 400 },
    );
  }
  const existing = new Set(clashes.map((c) => c.slug));

  let inserted = 0;
  let updated = 0;
  await prisma.$transaction(async (tx) => {
    for (const note of prepared) {
      const data = {
        examId: note.examId,
        subjectId: note.subjectId,
        title: note.title,
        titleBn: note.titleBn,
        summary: note.summary,
        summaryBn: note.summaryBn,
        content: note.content,
        contentBn: note.contentBn,
        readMinutes: note.readMinutes,
        kind: "NOTE",
        publishedAt: new Date(),
      };
      await tx.note.upsert({
        where: { slug: note.slug },
        create: { slug: note.slug, ...data },
        update: data,
      });
      if (existing.has(note.slug)) updated += 1;
      else inserted += 1;
    }
  });

  revalidateTag("notes", { expire: 0 });
  // Fire-and-forget: a publish must not fail because Bing was slow, and the note is already live.
  const origin = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://chakrabortyenterprise.shop").replace(/\/+$/, "");
  if (inserted + updated > 0) {
    void pingIndexNow(prepared.map((p) => `${origin}/notes/${p.slug}`));
  }

  return NextResponse.json({ inserted, updated, slugs: prepared.map((p) => p.slug) });
}
