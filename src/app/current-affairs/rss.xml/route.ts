import { headers } from "next/headers";
import { getCaFeedRows } from "@/lib/engagement-queries";

export const dynamic = "force-dynamic";

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function siteOrigin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  if (configured) return configured;
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** RSS 2.0 feed of current-affairs digests at /current-affairs/rss.xml. */
export async function GET() {
  const origin = await siteOrigin();
  const rows = await getCaFeedRows();

  const items = rows
    .map((row) => {
      const link = `${origin}/current-affairs/${row.slug}`;
      const date = (row.publishedAt ?? row.updatedAt).toUTCString();
      return `    <item>
      <title>${escapeXml(row.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${date}</pubDate>
      <description>${escapeXml(row.summary)}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>ExamPrep Bengal — Current Affairs</title>
    <link>${escapeXml(`${origin}/current-affairs`)}</link>
    <description>Daily current-affairs digests for WBSSC and Railway exam aspirants.</description>
    <language>en-in</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    status: 200,
    headers: {
      "content-type": "application/rss+xml; charset=utf-8",
      "cache-control": "public, max-age=600, s-maxage=600",
    },
  });
}
