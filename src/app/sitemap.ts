import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { SYLLABUS } from "@/data/syllabus";

// Generated at request time so it reflects the live catalogue and never
// touches the database during `next build` on a fresh clone.
export const dynamic = "force-dynamic";

const BASE = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [exams, notes, digests] = await Promise.all([
    prisma.exam.findMany({ where: { isActive: true }, select: { slug: true }, take: 100 }),
    prisma.note.findMany({
      where: { kind: "NOTE", publishedAt: { not: null }, exam: { isActive: true } },
      select: { slug: true, updatedAt: true },
      take: 500,
    }),
    prisma.note.findMany({
      where: { kind: "CA_DIGEST", publishedAt: { not: null, lte: new Date() } },
      select: { slug: true, publishedAt: true },
      take: 200,
    }),
  ]);

  const statics: MetadataRoute.Sitemap = [
    { url: `${BASE}/`, changeFrequency: "daily", priority: 1 },
    { url: `${BASE}/today`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/mocks`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/current-affairs`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/exams`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/notes`, changeFrequency: "weekly", priority: 0.7 },
    // Trust pages: static, never change except when the policy text is revised.
    ...["about", "contact", "privacy", "terms", "faq"].map((page) => ({
      url: `${BASE}/${page}`,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
  ];

  const examUrls: MetadataRoute.Sitemap = exams.flatMap((e) => [
    {
      url: `${BASE}/exams/${e.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    },
    // Syllabus pages are static data, so they exist for every active exam that has one.
    ...(SYLLABUS[e.slug]
      ? [
          {
            url: `${BASE}/exams/${e.slug}/syllabus`,
            changeFrequency: "monthly" as const,
            priority: 0.6,
          },
        ]
      : []),
  ]);

  const noteUrls: MetadataRoute.Sitemap = notes.map((n) => ({
    url: `${BASE}/notes/${n.slug}`,
    lastModified: n.updatedAt,
    changeFrequency: "monthly",
    priority: 0.5,
  }));

  const digestUrls: MetadataRoute.Sitemap = digests.map((d) => ({
    url: `${BASE}/current-affairs/${d.slug}`,
    lastModified: d.publishedAt ?? undefined,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  return [...statics, ...examUrls, ...noteUrls, ...digestUrls];
}
