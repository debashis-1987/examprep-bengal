import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { consumeToken } from "@/lib/email-tokens";
import { createSession } from "@/lib/auth";
import { siteOrigin } from "@/lib/mail";

/**
 * Verifying an address signs the candidate in.
 *
 * It has to be a route handler rather than the page: setting a session cookie is only allowed in a
 * route handler or a server action, and this way the one click in the mail actually lands them on
 * the dashboard instead of a login form.
 */
export const dynamic = "force-dynamic";

// The request URL inside the container is http://localhost:3000, so every redirect must be built
// against the public origin instead — otherwise the candidate lands on a host that does not exist.
const base = () => new URL(siteOrigin());

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  if (!token) {
    return NextResponse.redirect(new URL("/verify-email?bad=1", base()));
  }

  const userId = await consumeToken(token, "VERIFY", { replayMinutes: 60 }).catch(() => null);
  if (!userId) {
    return NextResponse.redirect(new URL("/verify-email?bad=1", base()));
  }

  await prisma.user.update({
    where: { id: userId },
    data: { emailVerifiedAt: new Date() },
  });

  await createSession(userId);
  return NextResponse.redirect(new URL("/dashboard?verified=1", base()));
}
