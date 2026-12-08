import { createHash } from "crypto";

/**
 * Shared helpers for the bulk import API.
 *
 * The import is idempotent on `sha1(normaliseStem(en.stem))`. Normalisation is
 * deliberately conservative and documented in docs/import-api.md:
 *   Unicode NFC → collapse all whitespace to single spaces → trim → lowercase.
 */

export const BENGALI_SCRIPT = /[\u0980-\u09ff]/;

export type OptionTuple = [string, string, string, string];

export type NormalisedText = {
  stem: string;
  options: OptionTuple;
  explanation: string;
};

export type PreparedQuestion = {
  index: number;
  examId: string;
  subjectId: string | null;
  topicId: string | null;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  correctOption: "A" | "B" | "C" | "D";
  imageUrl: string | null;
  sourceRef: string | null;
  /** Current-affairs digest this question belongs to (slug, resolved to Note.id at write time). */
  caDigestSlug: string | null;
  en: NormalisedText;
  bn: NormalisedText | null;
  stemHash: string;
};

export type ImportIssue = { index: number; reason: string };

export function normaliseStem(stem: string): string {
  return stem.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
}

export function hashStem(stem: string): string {
  return createHash("sha1").update(normaliseStem(stem)).digest("hex");
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function bengaliCount(value: string): number {
  return value.match(/[\u0980-\u09ff]/g)?.length ?? 0;
}

/** Validate and normalise one `en` / `bn` text block. */
export function parseTextBlock(
  raw: unknown,
  label: "en" | "bn"
): { ok: true; text: NormalisedText } | { ok: false; reason: string } {
  const obj = asRecord(raw);
  if (!obj) return { ok: false, reason: `${label} must be an object` };

  if (!nonEmpty(obj.stem)) return { ok: false, reason: `${label}.stem is required` };
  if (!nonEmpty(obj.explanation)) return { ok: false, reason: `${label}.explanation is required` };

  const options = obj.options;
  if (!Array.isArray(options) || options.length !== 4) {
    return { ok: false, reason: `${label}.options must contain exactly 4 options` };
  }
  if (!options.every((o) => nonEmpty(o))) {
    return { ok: false, reason: `${label}.options must all be non-empty strings` };
  }

  const trimmed = options.map((o) => (o as string).trim()) as OptionTuple;
  const unique = new Set(trimmed.map((o) => o.toLowerCase()));
  if (unique.size !== 4) {
    return { ok: false, reason: `${label}.options must be 4 distinct values` };
  }

  if (label === "bn") {
    const joined = `${obj.stem}\n${trimmed.join("\n")}\n${obj.explanation}`;
    if (bengaliCount(joined) === 0) {
      return { ok: false, reason: "bn must contain Bengali script" };
    }
  }

  return {
    ok: true,
    text: {
      stem: (obj.stem as string).trim(),
      options: trimmed,
      explanation: (obj.explanation as string).trim(),
    },
  };
}

/** Validate an optional image URL/path. Empty means "no image". */
export function parseImageUrl(raw: unknown): { ok: true; url: string | null } | { ok: false; reason: string } {
  if (raw === undefined || raw === null || raw === "") return { ok: true, url: null };
  if (typeof raw !== "string") return { ok: false, reason: "imageUrl must be a string" };
  const url = raw.trim();
  if (!url) return { ok: true, url: null };
  if (!(url.startsWith("/") || /^https?:\/\//i.test(url))) {
    return { ok: false, reason: "imageUrl must start with / or http(s)://" };
  }
  return { ok: true, url };
}

export function parseDifficulty(raw: unknown): "EASY" | "MEDIUM" | "HARD" | null {
  if (raw === undefined || raw === null || raw === "") return "MEDIUM";
  if (typeof raw !== "string") return null;
  const value = raw.trim().toUpperCase();
  return value === "EASY" || value === "MEDIUM" || value === "HARD" ? value : null;
}

export function correctOption(raw: unknown): "A" | "B" | "C" | "D" | null {
  if (typeof raw !== "number" || !Number.isInteger(raw) || raw < 0 || raw > 3) return null;
  return (["A", "B", "C", "D"] as const)[raw];
}
