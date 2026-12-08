/**
 * Where to send someone after a successful login.
 *
 * A `next` value is honoured only when it is a plain relative path ("/admin/questions") — never
 * "//evil.example" or an absolute URL — so the parameter cannot become an open redirect. Lives in
 * its own module because a "use server" file may only export async functions.
 */
export function loginDestination(next: unknown, role: string): string {
  const fallback = role === "ADMIN" ? "/admin" : "/dashboard";
  if (typeof next !== "string" || next.length === 0 || next.length > 512) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (next === "/login" || next.startsWith("/login?")) return fallback;
  return next;
}
