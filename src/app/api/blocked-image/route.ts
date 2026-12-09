import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * The image optimiser is not used by this app (no `next/image` anywhere) and several 2026 Next
 * advisories are RCE/DoS inside `/_next/image`. `images.unoptimized` stops `next/image` from calling
 * it, but on Vercel the endpoint still answers — the platform handles it before Next's proxy runs.
 * `vercel.json` therefore rewrites `/_next/image` here, and this route is the 404.
 */
export async function GET() {
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}
