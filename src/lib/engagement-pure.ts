/**
 * Pure helpers for the daily engagement layer.
 *
 * Everything here is dependency-free so it can be used by the seed script,
 * the auto-build scripts, the server pages and the verification suite without
 * pulling in Prisma or a browser environment.
 */

export const DAY_MS = 24 * 60 * 60 * 1000;
export const DAILY_QUESTION_COUNT = 10;
export const DAILY_QUIZ_MINUTES = 8;

/** UTC midnight of the given instant. All daily/weekly keys are UTC-based. */
/**
 * The app serves West Bengal: "today" must roll over at midnight IST (UTC+5:30), not at 05:30 IST
 * when UTC midnight arrives. India has no DST, so a fixed offset is correct and stable.
 */
export const APP_TZ_OFFSET_MIN = 330;

/** YYYY-MM-DD of the IST calendar day that `date` falls in. */
export function appDayKey(date: Date = new Date()): string {
  return new Date(date.getTime() + APP_TZ_OFFSET_MIN * 60_000).toISOString().slice(0, 10);
}

/** The UTC instant of IST midnight for the day `date` falls in. */
export function appDayStart(date: Date = new Date()): Date {
  const shifted = new Date(date.getTime() + APP_TZ_OFFSET_MIN * 60_000);
  const midnight = Date.UTC(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate()
  );
  return new Date(midnight - APP_TZ_OFFSET_MIN * 60_000);
}

export function utcDayStart(date: Date = new Date()): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
}

/** YYYY-MM-DD key for a day (UTC). */
export function dayKey(date: Date): string {
  return utcDayStart(date).toISOString().slice(0, 10);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/** ISO-8601 week number and week-based year (UTC). */
export function isoWeekInfo(date: Date = new Date()): {
  isoYear: number;
  isoWeek: number;
  weekStart: Date;
  weekEnd: Date;
} {
  const day = utcDayStart(date);
  const weekday = day.getUTCDay() || 7; // Mon = 1 … Sun = 7
  const thursday = new Date(day.getTime() + (4 - weekday) * DAY_MS);
  const isoYear = thursday.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const isoWeek = Math.ceil(
    ((thursday.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7
  );
  const weekStart = new Date(day.getTime() - (weekday - 1) * DAY_MS);
  const weekEnd = new Date(weekStart.getTime() + 7 * DAY_MS - 1);
  return { isoYear, isoWeek, weekStart, weekEnd };
}

/** Deterministic 32-bit string hash (FNV-1a). */
export function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Small deterministic PRNG so a given (exam, day) always picks the same set. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type StageSection = { name: string; questions: number };

/** Parse `ExamStage.sectionsJson`, tolerating malformed rows. */
export function parseSections(json: string): StageSection[] {
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (s): s is StageSection =>
          !!s && typeof s.name === "string" && Number.isFinite(s.questions)
      )
      .map((s) => ({ name: s.name, questions: Math.max(0, Math.floor(s.questions)) }));
  } catch {
    return [];
  }
}

const SECTION_ALIASES: { keys: RegExp; subjects: RegExp[] }[] = [
  { keys: /\benglish\b/i, subjects: [/english/i] },
  { keys: /\breason/i, subjects: [/reason/i] },
  { keys: /sci(ence)?/i, subjects: [/science/i] },
  { keys: /\b(math|maths|arith|quant)/i, subjects: [/math/i, /aptitude/i, /quant/i] },
  { keys: /\b(gk|ga|gs|general)\b/i, subjects: [/awareness/i, /knowledge/i, /general studies/i, /polity/i, /\bgeneral\b/i] },
];

/**
 * Best-effort mapping of an exam-stage section name (e.g. "GS", "GenSci",
 * "Arithmetic") to an existing Subject name for that exam. Falls back to the
 * supplied default (usually the exam's first subject).
 */
export function resolveSectionSubject(
  sectionName: string,
  subjectNames: string[],
  fallback?: string
): string | undefined {
  if (subjectNames.length === 0) return undefined;
  const group = SECTION_ALIASES.find((g) => g.keys.test(sectionName));
  if (group) {
    for (const pattern of group.subjects) {
      const match = subjectNames.find((name) => pattern.test(name));
      if (match) return match;
    }
  }
  // No blind fallback: returning subjectNames[0] used to put Indian Polity questions in a
  // section the pattern never named. An unresolved section simply contributes nothing.
  return fallback && subjectNames.includes(fallback) ? fallback : undefined;
}

/**
 * Split `total` questions into a 30/50/20 EASY/MEDIUM/HARD mix.
 * Rounding stays exact: the medium bucket absorbs the remainder.
 */
export function difficultyPlan(total: number): {
  EASY: number;
  MEDIUM: number;
  HARD: number;
} {
  const easy = Math.round(total * 0.3);
  const hard = Math.round(total * 0.2);
  return { EASY: easy, MEDIUM: Math.max(0, total - easy - hard), HARD: hard };
}

export type CandidateQuestion = {
  id: string;
  subjectName: string | null;
  topicId: string | null;
  topicWeight: number;
  difficulty: string;
  createdAt: Date;
};

/**
 * Weighted sample without replacement. Weight combines the topic weight (when
 * the pool is larger than needed) with a deterministic random jitter, so the
 * same seed always yields the same questions for the same day.
 */
export function weightedSample<T extends { id: string; topicWeight: number }>(
  pool: T[],
  count: number,
  random: () => number
): T[] {
  if (count <= 0 || pool.length === 0) return [];
  const scored = pool.map((item) => ({
    item,
    score: Math.max(0.01, item.topicWeight) * (0.5 + random()),
  }));
  scored.sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id));
  return scored.slice(0, Math.min(count, pool.length)).map((s) => s.item);
}

/**
 * Daily pick ordering: 60% recent-first (newest `createdAt` first) and 40%
 * deterministic random. Newest questions float to the top without making the
 * quiz repeat identically every day.
 */
export function rankDailyCandidates<T extends { id: string; createdAt: Date }>(
  pool: T[],
  random: () => number
): T[] {
  const byDate = [...pool].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime() || a.id.localeCompare(b.id)
  );
  const recency = new Map<string, number>();
  const denom = Math.max(1, byDate.length - 1);
  byDate.forEach((q, rank) => recency.set(q.id, 1 - rank / denom));

  return pool
    .map((item) => ({
      item,
      score: 0.6 * (recency.get(item.id) ?? 0) + 0.4 * random(),
    }))
    .sort((a, b) => b.score - a.score || b.item.createdAt.getTime() - a.item.createdAt.getTime())
    .map((s) => s.item);
}
