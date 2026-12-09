/**
 * IndexNow: tell Bing (and the engines that follow it) about a URL the moment it goes live.
 *
 * Google ignores IndexNow and needs Search Console, but Bing/Yandex/Seznam and several smaller
 * engines pick this up within minutes, and it costs one unauthenticated POST. The key is public by
 * design — it is served as /<key>.txt so the engine can confirm we own the host.
 *
 * Failure must never break a publish, so this resolves to a result instead of throwing.
 */
const KEY = "738a95c7f403ef6b71efcd2bb8180853";

export async function pingIndexNow(urls: string[]): Promise<{ ok: boolean; status?: number; sent: number }> {
  const host = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://chakrabortyenterprise.shop").replace(/^https?:\/\//, "").replace(/\/+$/, "");
  const list = urls.filter((u) => u.startsWith("https://")).slice(0, 10000);
  if (list.length === 0) return { ok: false, sent: 0 };
  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host,
        key: KEY,
        keyLocation: `https://${host}/${KEY}.txt`,
        urlList: list,
      }),
      cache: "no-store",
    });
    return { ok: res.ok, status: res.status, sent: list.length };
  } catch {
    return { ok: false, sent: list.length };
  }
}

export const indexNowKey = KEY;
