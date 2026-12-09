import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Liveness + readiness probe.
 *
 *   GET /api/health
 *   200 { status: "ok",   db: "up",   sha, uptimeSec, latencyMs }
 *   503 { status: "degraded", db: "down", sha, uptimeSec, error: "database unavailable" }
 *
 * Used by docker-compose healthchecks and by the zero-downtime deploy step
 * (poll this until it returns 200 before switching traffic over). It is a PUBLIC endpoint, so the
 * failure body carries nothing but a fixed string: a driver message can name the host, the user or
 * the port.
 */
export async function GET() {
  const sha =
    process.env.GIT_SHA ??
    process.env.VERCEL_GIT_COMMIT_SHA ??
    process.env.COMMIT_SHA ??
    "unknown";

  const started = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        status: "ok",
        db: "up",
        sha,
        uptimeSec: Math.round(process.uptime()),
        latencyMs: Date.now() - started,
      },
      { status: 200, headers: { "cache-control": "no-store" } }
    );
  } catch (error) {
    // Full detail stays in the server log; the response is deliberately opaque.
    console.error("[health] database check failed:", error);
    return NextResponse.json(
      {
        status: "degraded",
        db: "down",
        sha,
        uptimeSec: Math.round(process.uptime()),
        error: "database unavailable",
      },
      { status: 503, headers: { "cache-control": "no-store" } }
    );
  }
}
