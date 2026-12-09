import { NextResponse, type NextRequest } from "next/server";

/*
 * Next 16 renamed the `middleware` file convention to `proxy`: the same request-time boundary, but
 * it now runs on the Node.js runtime instead of Edge (the `runtime` option is not allowed here).
 * Nothing else changed — NextResponse, cookies and the matcher all behave as before.
 */

const PROTECTED = ["/dashboard", "/attempts", "/bookmarks", "/admin"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The image optimizer is never used by this app (question figures go through /questions/...), and
  // several 2026 Next advisories are RCE/DoS inside that endpoint. On the VPS nginx refuses it; this
  // covers hosts where nginx is not in front (Vercel).
  if (pathname === "/_next/image") {
    return new NextResponse("Not found", { status: 404 });
  }

  const isProtected = PROTECTED.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
  if (!isProtected) return NextResponse.next();

  const token = request.cookies.get("ep_session")?.value;
  if (!token) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/attempts/:path*",
    "/bookmarks/:path*",
    "/admin/:path*",
    "/_next/image",
  ],
};
