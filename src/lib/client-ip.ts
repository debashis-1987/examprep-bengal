/**
 * The client's address, as far as this app should trust it.
 *
 * nginx sits in front and overwrites `X-Real-IP` with `$remote_addr`, so that header cannot be
 * spoofed by a client. `X-Forwarded-For` is only a fallback, and then the LAST hop is used — the
 * one our own proxy appended — never the first, which is whatever the caller chose to send.
 * Reading `split(",")[0]` (as this app did) let anyone bypass the login throttle and the report
 * rate limit by rotating a fake first entry.
 */
export function clientIp(headersLike: { get(name: string): string | null }): string {
  const real = headersLike.get("x-real-ip")?.trim();
  if (real) return real;

  const forwarded = headersLike.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((h) => h.trim())
      .filter(Boolean);
    if (hops.length > 0) return hops[hops.length - 1]!;
  }
  return "unknown";
}
