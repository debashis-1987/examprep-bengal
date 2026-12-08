import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { consumeToken } from "@/lib/email-tokens";
import { createSession } from "@/lib/auth";

/**
 * Verifying an address signs the candidate in.
 *
 * It has to be a route handler rather than the page: setting a session cookie is only allowed in a
 * route handler or a server action, and this way the one click in the mail actually lands them on
 * the dashboard instead of a login form.
 */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  if (!token) {
    return NextResponse.redirect(new URL("/verify-email?bad=1", request.url));
  }

  const userId = await consumeToken(token, "VERIFY").catch(() => null);
  if (!userId) {
    return NextResponse.redirect(new URL("/verify-email?bad=1", request.url));
  }

  await prisma.user.update({
    where: { id: userId },
    data: { emailVerifiedAt: new Date() },
  });

  await createSession(userId);
  return NextResponse.redirect(new URL("/dashboard?verified=1", request.url));
}
