import type { Metadata } from "next";

/**
 * Per-page metadata in one place.
 *
 * Two things went wrong without this: no page had a canonical URL, and a detail page inherited the
 * site-wide description and `og:url` from the root layout, so every note advertised itself as the
 * homepage. Search engines treat that as duplicate metadata and social previews link to the wrong
 * place. `openGraph` is replaced wholesale by a page (Next merges metadata shallowly), so the shared
 * fields are repeated here rather than inherited.
 */
const BASE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://chakrabortyenterprise.shop").replace(/\/+$/, "");

const OG_IMAGE = {
  url: "/og-default.png",
  width: 1200,
  height: 630,
  alt: "ExamPrep Bengal — free mock tests for WBSSC Group C & D and RRB NTPC, Group D, ALP",
};

export type PageMetaInput = {
  /** Path relative to the site root, e.g. "/notes/foo". Used for both canonical and og:url. */
  path: string;
  title?: string;
  description?: string;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  /** Auth pages, dashboards and anything else that must stay out of the index. */
  noindex?: boolean;
};

export function pageMetadata({
  path,
  title,
  description,
  type = "website",
  publishedTime,
  modifiedTime,
  noindex,
}: PageMetaInput): Metadata {
  const url = `${BASE}${path === "/" ? "" : path}`;
  return {
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
    alternates: { canonical: url },
    openGraph: {
      type,
      url,
      siteName: "ExamPrep Bengal",
      locale: "en_IN",
      ...(title ? { title } : {}),
      ...(description ? { description } : {}),
      images: [OG_IMAGE],
      ...(publishedTime ? { publishedTime } : {}),
      ...(modifiedTime ? { modifiedTime } : {}),
    },
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
  };
}

export const siteBase = () => BASE;

/**
 * Pages that build their metadata from the request language already have a `generateMetadata`;
 * a second `metadata` export is a build error. This folds the canonical URL and a complete
 * openGraph block into whatever those functions return.
 */
export function withCanonical(meta: Metadata, path: string): Metadata {
  const url = `${BASE}${path === "/" ? "" : path}`;
  const title = typeof meta.title === "string" ? meta.title : undefined;
  return {
    ...meta,
    alternates: { ...(meta.alternates ?? {}), canonical: url },
    openGraph: {
      type: "website",
      siteName: "ExamPrep Bengal",
      locale: "en_IN",
      images: [OG_IMAGE],
      ...(meta.openGraph ?? {}),
      url,
      ...(title ? { title } : {}),
      ...(meta.description ? { description: meta.description } : {}),
    },
  };
}

/**
 * `unstable_cache` serialises its return value, so a Date field read through it arrives as a string.
 * This accepts either and yields an ISO string for schema/sitemap output.
 */
export function toIso(value: unknown): string | undefined {
  if (!value) return undefined;
  const date = value instanceof Date ? value : new Date(value as string);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}
