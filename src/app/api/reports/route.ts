import { NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { clientIp } from "@/lib/client-ip";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/reports — a candidate reports a problem with a published question.
 *
 * This is the takedown path the accuracy policy promises: three DISTINCT reporters hide the
 * question (isActive = false) immediately, without waiting for the nightly audit. An anonymous
 * report is keyed on a salted hash of the IP, so one person cannot hide a question alone by
 * reporting it three times (a duplicate within 24h is ignored for the same reporter).
 */

const REASONS = new Set(["WRONG_ANSWER", "AMBIGUOUS", "TYPO", "OUT_OF_SYLLABUS", "OTHER"]);
const AUTO_HIDE_AT = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Salt for anonymous reporter keys. A hardcoded fallback makes the hash of an IPv4 address
 * reversible by brute force (2^32 candidates), which would turn "anonymous" reports into a public
 * IP log. A per-PROCESS random salt is just as wrong on a serverless platform: every instance would
 * mint its own, so one reporter could produce unlimited "distinct" keys and self-hide a question.
 *
 * Order: REPORT_SALT (set it, it is in .env and in the Vercel project) → a stable value derived from
 * a secret the deployment already has. Never a per-process random value in production.
 */
const SALT =
  process.env.REPORT_SALT?.trim() ||
  createHash("sha256")
    .update(`report-salt|${process.env.DATABASE_URL ?? "dev"}`)
    .digest("hex")
    .slice(0, 32);

if (!process.env.REPORT_SALT?.trim() && process.env.NODE_ENV === "production") {
  console.error(
    "[reports] REPORT_SALT is not set — falling back to a derived value. Set REPORT_SALT so the " +
      "reporter hashes stay stable across deployments."
  );
}

/** Flood guard: a script could otherwise insert unlimited report rows. */
const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 60 * 60 * 1000;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be valid JSON" }, { status: 400 });
  }

  const item = (body ?? {}) as Record<string, unknown>;
  const questionId = typeof item.questionId === "string" ? item.questionId.trim() : "";
  const reason = typeof item.reason === "string" ? item.reason.trim().toUpperCase() : "";
  const detailRaw = typeof item.detail === "string" ? item.detail.trim() : "";

  if (!questionId) {
    return NextResponse.json({ error: "questionId is required" }, { status: 400 });
  }
  if (!REASONS.has(reason)) {
    return NextResponse.json({ error: `reason must be one of ${[...REASONS].join(", ")}` }, { status: 400 });
  }

  const question = await prisma.question.findUnique({
    where: { id: questionId },
    select: { id: true, isActive: true },
  });
  if (!question) {
    return NextResponse.json({ error: "unknown question" }, { status: 404 });
  }

  const user = await getCurrentUser();
  const ip = clientIp(request.headers);
  const reporterKey =
    user?.id ??
    "ip:" + createHash("sha256").update(`${ip}|${SALT}`).digest("hex").slice(0, 24);

  // Rate limit from the database, not from an in-process Map: on Vercel each instance would keep
  // its own counters, so a script could multiply its allowance by hitting different instances.
  // QuestionReport already stores the reporter key, so the check is a count over the window.
  const hourly = await prisma.questionReport.count({
    where: { reporterKey, createdAt: { gte: new Date(Date.now() - RATE_WINDOW_MS) } },
  });
  if (hourly >= RATE_LIMIT) {
    return NextResponse.json({ error: "Too many reports — try again later." }, { status: 429 });
  }
  const recent = await prisma.questionReport.findFirst({
    where: { questionId, reporterKey, createdAt: { gte: new Date(Date.now() - DAY_MS) } },
    select: { id: true },
  });
  if (recent) {
    // Same person, same question, same day: accept silently, do not count again.
    return NextResponse.json({ ok: true, duplicate: true, hidden: !question.isActive });
  }

  await prisma.questionReport.create({
    data: {
      questionId,
      userId: user?.id ?? null,
      reason,
      detail: detailRaw ? detailRaw.slice(0, 500) : null,
      reporterKey,
    },
  });

  const reporters = await prisma.questionReport.findMany({
    where: { questionId, status: { not: "DISMISSED" } },
    select: { reporterKey: true },
  });
  const distinct = new Set(reporters.map((r) => r.reporterKey)).size;

  let hidden = false;
  if (distinct >= AUTO_HIDE_AT && question.isActive) {
    await prisma.question.update({ where: { id: questionId }, data: { isActive: false } });
    hidden = true;
  }

  return NextResponse.json({ ok: true, distinct, hidden });
}
