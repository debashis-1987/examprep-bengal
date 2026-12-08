import { NextResponse, type NextRequest } from "next/server";
import { LANG_COOKIE, isLang } from "@/lib/i18n";

/**
 * Persist the interface language without re-rendering the current route.
 *
 * The in-test EN / বাং switch must never re-resolve the question paper, so it
 * cannot use `setLangAction` (a server action re-renders the page and would
 * swap the question text). A route handler writes the same cookie and returns
 * JSON, so the client keeps its state, timer and answers untouched.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const lang = isLang(body?.lang) ? body.lang : null;
  if (!lang) {
    return NextResponse.json({ ok: false, error: "unsupported lang" }, { status: 400 });
  }

  const response = NextResponse.json({ ok: true, lang });
  response.cookies.set(LANG_COOKIE, lang, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}
