import { BENGALI_SCRIPT } from "./import";

/**
 * Validation for the optional `digest` block of the bulk import API.
 *
 * A current-affairs digest is a `Note` with `kind = "CA_DIGEST"`: a title, a
 * summary, a markdown body and an ordered list of headlines. The pipeline that
 * writes them is the only producer, so the rules here are strict about the two
 * things that make a digest trustworthy: every headline carries a source URL,
 * and no digest is accepted without a headline list.
 */

export type DigestHeadline = {
  date: string | null;
  title: string;
  titleBn: string | null;
  summary: string | null;
  summaryBn: string | null;
  url: string;
  source: string | null;
};

export type PreparedDigest = {
  slug: string;
  examId: string;
  title: string;
  titleBn: string | null;
  summary: string;
  summaryBn: string | null;
  content: string;
  contentBn: string | null;
  readMinutes: number;
  publishedAt: Date | null;
  headlines: DigestHeadline[];
};

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_HEADLINES = 15;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function text(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function optionalText(
  value: unknown,
  field: string,
  max: number,
  problems: string[],
  requireBengali = false
): string | null {
  if (value === undefined || value === null || value === "") return null;
  const v = text(value);
  if (!v) return null;
  if (v.length > max) {
    problems.push(`${field} is longer than ${max} characters`);
    return null;
  }
  if (requireBengali && !BENGALI_SCRIPT.test(v)) {
    problems.push(`${field} must contain Bengali script`);
  }
  return v;
}

function requiredText(
  value: unknown,
  field: string,
  max: number,
  problems: string[]
): string | null {
  const v = text(value);
  if (!v) {
    problems.push(`${field} is required`);
    return null;
  }
  if (v.length > max) {
    problems.push(`${field} is longer than ${max} characters`);
    return null;
  }
  return v;
}

function parseHeadlines(raw: unknown, problems: string[]): DigestHeadline[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    problems.push("digest.headlines must be a non-empty array");
    return [];
  }
  if (raw.length > MAX_HEADLINES) {
    problems.push(`digest.headlines is limited to ${MAX_HEADLINES} items`);
    return [];
  }

  const out: DigestHeadline[] = [];
  raw.forEach((item, index) => {
    const rec = asRecord(item);
    if (!rec) {
      problems.push(`digest.headlines[${index}] must be an object`);
      return;
    }
    const title = requiredText(rec.title, `digest.headlines[${index}].title`, 300, problems);
    const url = requiredText(rec.url, `digest.headlines[${index}].url`, 500, problems);
    if (url && !/^https?:\/\//i.test(url)) {
      problems.push(`digest.headlines[${index}].url must be an http(s) URL`);
    }

    let date: string | null = null;
    if (rec.date !== undefined && rec.date !== null && rec.date !== "") {
      const d = text(rec.date);
      if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(`${d}T00:00:00Z`))) {
        problems.push(`digest.headlines[${index}].date must be YYYY-MM-DD`);
      } else {
        date = d;
      }
    }

    out.push({
      date,
      title: title ?? "",
      titleBn: optionalText(rec.titleBn, `digest.headlines[${index}].titleBn`, 300, problems, true),
      summary: optionalText(rec.summary, `digest.headlines[${index}].summary`, 600, problems),
      summaryBn: optionalText(
        rec.summaryBn,
        `digest.headlines[${index}].summaryBn`,
        600,
        problems,
        true
      ),
      url: url ?? "",
      source: optionalText(rec.source, `digest.headlines[${index}].source`, 120, problems),
    });
  });

  if (out.length !== raw.length) return [];
  return out;
}

/**
 * Validate the digest block. Returns the prepared row plus a human-readable
 * problem list; the caller must refuse the whole batch when the list is longer
 * than zero (the import API is all-or-nothing).
 */
export function parseDigest(
  raw: unknown,
  examIdBySlug: Map<string, string>
): { ok: true; digest: PreparedDigest } | { ok: false; problems: string[] } {
  const problems: string[] = [];
  const rec = asRecord(raw);
  if (!rec) return { ok: false, problems: ["digest must be an object"] };

  const slug = requiredText(rec.slug, "digest.slug", 90, problems);
  if (slug && !SLUG.test(slug)) {
    problems.push("digest.slug must be lowercase letters, digits and hyphens");
  }

  const examSlug = requiredText(rec.examSlug, "digest.examSlug", 60, problems);
  const examId = examSlug ? examIdBySlug.get(examSlug) : undefined;
  if (examSlug && !examId) {
    problems.push(`digest.examSlug "${examSlug}" is unknown`);
  }

  const title = requiredText(rec.title, "digest.title", 200, problems);
  const summary = requiredText(rec.summary, "digest.summary", 400, problems);
  const content = requiredText(rec.content, "digest.content", 20000, problems);
  const contentBn = optionalText(rec.contentBn, "digest.contentBn", 20000, problems, true);

  let readMinutes = 4;
  if (rec.readMinutes !== undefined && rec.readMinutes !== null) {
    if (typeof rec.readMinutes !== "number" || !Number.isFinite(rec.readMinutes)) {
      problems.push("digest.readMinutes must be a number");
    } else if (rec.readMinutes < 1 || rec.readMinutes > 30) {
      problems.push("digest.readMinutes must be between 1 and 30");
    } else {
      readMinutes = Math.round(rec.readMinutes);
    }
  }

  let publishedAt: Date | null = null;
  if (rec.publishedAt !== undefined && rec.publishedAt !== null && rec.publishedAt !== "") {
    const parsed = new Date(String(rec.publishedAt));
    if (Number.isNaN(parsed.getTime())) {
      problems.push("digest.publishedAt must be an ISO timestamp");
    } else if (parsed.getTime() > Date.now() + 24 * 60 * 60 * 1000) {
      // The site hides anything dated in the future, so a bad clock upstream would publish a
      // digest that no reader can see. Refuse rather than accept an invisible row.
      problems.push("digest.publishedAt is more than 24h in the future");
    } else {
      publishedAt = parsed;
    }
  }

  const headlines = parseHeadlines(rec.headlines, problems);

  const titleBn = optionalText(rec.titleBn, "digest.titleBn", 200, problems, true);
  const summaryBn = optionalText(rec.summaryBn, "digest.summaryBn", 400, problems, true);

  if (problems.length > 0) return { ok: false, problems };

  return {
    ok: true,
    digest: {
      slug: slug as string,
      examId: examId as string,
      title: title as string,
      titleBn,
      summary: summary as string,
      summaryBn,
      content: content as string,
      contentBn,
      readMinutes,
      publishedAt,
      headlines,
    },
  };
}
