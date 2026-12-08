import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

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
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || "unknown";
  const reporterKey =
    user?.id ??
    "ip:" + createHash("sha256").update(`${ip}|${process.env.REPORT_SALT ?? "examprep"}`).digest("hex").slice(0, 24);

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
