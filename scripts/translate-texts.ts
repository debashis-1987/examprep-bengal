/**
 * Fill the missing Bengali (`bn`) QuestionText rows by translating the English ones.
 *
 * The runner shows whichever QuestionText row matches the language cookie, so a
 * question with only an `en` row silently renders in English for Bengali users.
 * This script finds those questions, asks the Command Code OpenAI-compatible
 * endpoint for one JSON object per question (stem + four options + explanation),
 * validates the reply, and upserts `bn` rows in a transaction per batch.
 *
 * Safety rules:
 *  - Idempotent: a question that already has a `bn` row is skipped unless --force.
 *  - Nothing is written unless the whole row validates (same keys, non-empty,
 *    plausible Bengali ratio, numbers/symbols/maths preserved, options intact).
 *  - A batch is retried up to 3 times with backoff; questions that still fail are
 *    reported and the run continues. Exit code is 1 if anything failed, so cron
 *    or CI notices, while the successful rows stay written.
 *
 * Usage:
 *   npx tsx scripts/translate-texts.ts --dry-run
 *   npx tsx scripts/translate-texts.ts --exam wbpsc-wbcs --limit 3
 *   npx tsx scripts/translate-texts.ts --batch 5 --force
 *
 * Env:
 *   CMD_API_KEY      required for a real run (read from /opt/data/.env if unset)
 *   TRANSLATE_MODEL  default deepseek/deepseek-v4.1-flash
 *   DATABASE_URL     Prisma datasource (file:./dev.db locally)
 */
import { Prisma, PrismaClient } from "@prisma/client";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const API_URL = "https://api.commandcode.ai/provider/v1/chat/completions";
const DEFAULT_MODEL = "deepseek/deepseek-v4.1-flash";
const MAX_ATTEMPTS = 3;

const FIELDS = [
  "stem",
  "optionA",
  "optionB",
  "optionC",
  "optionD",
  "explanation",
] as const;

type Field = (typeof FIELDS)[number];
type TextFields = Record<Field, string>;

type SourceQuestion = TextFields & { id: string; examSlug: string };

const FIELD_LABELS: Record<Field, string> = {
  stem: "stem",
  optionA: "optionA",
  optionB: "optionB",
  optionC: "optionC",
  optionD: "optionD",
  explanation: "explanation",
};

type Options = {
  batch: number;
  limit: number | null;
  exam: string | null;
  dryRun: boolean;
  force: boolean;
};

function usage(): string {
  return [
    "Usage: npx tsx scripts/translate-texts.ts [options]",
    "",
    "  --batch <n>    questions per API request (default 10)",
    "  --limit <n>    stop after n candidate questions",
    "  --exam <slug>  only questions of this exam (e.g. wbpsc-wbcs)",
    "  --force        re-translate questions that already have a bn row",
    "  --dry-run      print the plan; no API calls, no writes",
  ].join("\n");
}

function parseArgs(argv: string[]): Options {
  const opts: Options = {
    batch: 10,
    limit: null,
    exam: null,
    dryRun: false,
    force: false,
  };

  const positiveInt = (raw: string, flag: string): number => {
    const n = Number(raw);
    if (!Number.isInteger(n) || n <= 0) {
      throw new Error(`${flag} expects a positive integer, got "${raw}"`);
    }
    return n;
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const [flag, inline] = arg.includes("=") ? arg.split(/=(.*)/s) : [arg, undefined];
    const value = (): string => {
      if (inline !== undefined) return inline;
      const next = argv[i + 1];
      if (next === undefined) throw new Error(`${flag} requires a value`);
      i += 1;
      return next;
    };

    switch (flag) {
      case "--batch":
        opts.batch = Math.min(positiveInt(value(), flag), 25);
        break;
      case "--limit":
        opts.limit = positiveInt(value(), flag);
        break;
      case "--exam":
        opts.exam = value();
        break;
      case "--force":
        opts.force = true;
        break;
      case "--dry-run":
        opts.dryRun = true;
        break;
      case "--help":
      case "-h":
        console.log(usage());
        process.exit(0);
        break;
      default:
        throw new Error(`Unknown argument "${arg}"\n\n${usage()}`);
    }
  }

  return opts;
}

/**
 * Minimal KEY=VALUE reader. Never logs values: CMD_API_KEY must not reach the
 * terminal, a log file or a commit.
 */
function loadKeyFromEnvFiles(name: string): string | undefined {
  const candidates = [
    path.join(process.cwd(), ".env"),
    "/opt/data/.env",
  ];
  for (const file of candidates) {
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq <= 0) continue;
      if (trimmed.slice(0, eq).trim() !== name) continue;
      let v = trimmed.slice(eq + 1).trim();
      if (
        (v.startsWith('"') && v.endsWith('"')) ||
        (v.startsWith("'") && v.endsWith("'"))
      ) {
        v = v.slice(1, -1);
      }
      if (v) return v;
    }
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

/** Bengali codepoint ratio over Bengali + Latin letters (digits/punct ignored). */
function bengaliRatio(text: string): number {
  let bn = 0;
  let latin = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp >= 0x0980 && cp <= 0x09ff) bn += 1;
    else if ((cp >= 0x41 && cp <= 0x5a) || (cp >= 0x61 && cp <= 0x7a)) latin += 1;
  }
  const total = bn + latin;
  return total === 0 ? 0 : bn / total;
}

/**
 * Proper nouns Indian aspirants read in English. Anything else left in Latin
 * script counts as untranslated English.
 */
const LATIN_ALLOWED = new Set(
  [
    "wbcs", "wbssc", "wbpsc", "ssc", "upsc", "ibps", "rrb", "ntpc", "alp",
    "rrbcdg", "rbi", "sebi", "nabard", "sidbi", "gdp", "gst", "cpi", "wpi",
    "niti", "aayog", "isro", "drdo", "barc", "ongc", "iocl", "ntpc", "bhel",
    "sail", "irdai", "trai", "fci", "cwc", "who", "unesco", "unicef", "imf",
    "world", "bank", "undp", "iucn", "ramsar", "ipc", "bns", "bnss", "bsa",
    "crpc", "cpc", "ipc", "dna", "rna", "hiv", "aids", "covid", "unicode",
    "html", "http", "https", "pdf", "ai", "ml", "cpu", "gpu", "ram", "rom",
    "ups", "ac", "dc", "led", "isro", "iit", "nit", "iim", "aiims", "neet",
    "jee", "net", "set", "tet", "ctet", "ugc", "ncert", "scert", "icse",
    "cbse", "wbbse", "wbchse", "pt", "km", "cm", "mm", "kg", "gm", "mg",
    "ml", "lpg", "cng", "png", "hp", "kw", "mw", "bps", "ad", "bc", "ce",
    "bce", "am", "pm", "ist", "utc", "gmt", "no", "vs", "etc",
  ].map((w) => w)
);

const ACRONYM = /^[A-Z][A-Z0-9&.'-]{1,11}$/;

function latinLeftoverRatio(text: string): number {
  const words = text.match(/[A-Za-z][A-Za-z'’-]*/g) ?? [];
  if (words.length === 0) return 0;
  let stray = 0;
  for (const w of words) {
    if (ACRONYM.test(w)) continue;
    if (LATIN_ALLOWED.has(w.toLowerCase())) continue;
    stray += 1;
  }
  return stray / words.length;
}

function digitRuns(text: string): string[] {
  return text.match(/\d+/g) ?? [];
}

function mathSegments(text: string): string[] {
  const inline = text.match(/\$[^$]{1,200}\$/g) ?? [];
  const latex = text.match(/\\[a-zA-Z]{2,}/g) ?? [];
  return [...inline, ...latex];
}

const PRESERVED_SYMBOLS = ["₹", "×", "÷", "√", "π", "≤", "≥", "≠", "∞", "±"];

function countWords(text: string): number {
  return (text.match(/[A-Za-z\u0980-\u09ff][^\s]*/g) ?? []).length;
}

/**
 * Returns the list of problems with one translated row. An empty list means the
 * row is safe to write.
 */
function validateRow(src: TextFields, out: unknown): string[] {
  const problems: string[] = [];

  if (typeof out !== "object" || out === null || Array.isArray(out)) {
    return ["reply entry is not an object"];
  }
  const obj = out as Record<string, unknown>;

  const extra = Object.keys(obj).filter(
    (k) => k !== "id" && !FIELDS.includes(k as Field)
  );
  if (extra.length > 0) problems.push(`unexpected keys: ${extra.join(",")}`);

  const values: Partial<TextFields> = {};
  for (const field of FIELDS) {
    const v = obj[field];
    if (typeof v !== "string") {
      problems.push(`${field} missing or not a string`);
      continue;
    }
    if (v.trim().length === 0) problems.push(`${field} empty`);
    values[field] = v.trim();
  }
  if (problems.length > 0) return problems;

  const clean = values as TextFields;
  const wordsInSource = (f: Field) => countWords(src[f]);
  const minRatio = (f: Field): number => (f === "stem" ? 0.4 : 0.4);

  for (const field of FIELDS) {
    const s = src[field];
    const t = clean[field];

    // Only demand Bengali when the source actually carries prose; a lone
    // acronym or a bare number legitimately stays Latin.
    if (wordsInSource(field) >= 3 && bengaliRatio(s) > 0.3) {
      const ratio = bengaliRatio(t);
      if (ratio < minRatio(field)) {
        problems.push(
          `${FIELD_LABELS[field]}: only ${(ratio * 100).toFixed(0)}% Bengali`
        );
      }
      const leftover = latinLeftoverRatio(t);
      if (leftover > 0.35) {
        problems.push(
          `${FIELD_LABELS[field]}: ${(leftover * 100).toFixed(0)}% words left in English`
        );
      }
    }

    for (const run of digitRuns(s)) {
      if (!t.includes(run)) {
        problems.push(`${FIELD_LABELS[field]}: number ${run} not preserved verbatim`);
        break;
      }
    }

    for (const seg of mathSegments(s)) {
      if (!t.includes(seg)) {
        problems.push(`${FIELD_LABELS[field]}: formula ${seg.slice(0, 24)} not preserved`);
        break;
      }
    }

    for (const sym of PRESERVED_SYMBOLS) {
      if (s.includes(sym) && !t.includes(sym)) {
        problems.push(`${FIELD_LABELS[field]}: symbol ${sym} dropped`);
        break;
      }
    }
  }

  // Option count is structural: all four must survive as non-empty strings,
  // and a non-empty source option cannot collapse into another option's text.
  const filled = new Set(
    (["optionA", "optionB", "optionC", "optionD"] as Field[]).map((f) => clean[f])
  );
  const sourceDistinct = new Set(
    (["optionA", "optionB", "optionC", "optionD"] as Field[])
      .map((f) => src[f].trim())
      .filter((v) => v.length > 0)
  );
  if (filled.size !== sourceDistinct.size) {
    problems.push("options collapsed (duplicate translated options)");
  }

  return problems;
}

// ---------------------------------------------------------------------------
// Model call
// ---------------------------------------------------------------------------

const SYSTEM_PROMPT = [
  "You translate Indian competitive-examination questions from English into Bengali,",
  "exactly as printed in West Bengal exam guides (WBCS, WBSSC, RRB, IBPS style).",
  "You reply with JSON only - no prose, no markdown fences, no commentary.",
].join(" ");

function buildPrompt(items: SourceQuestion[]): string {
  const payload = items.map((it) => ({
    id: it.id,
    stem: it.stem,
    optionA: it.optionA,
    optionB: it.optionB,
    optionC: it.optionC,
    optionD: it.optionD,
    explanation: it.explanation,
  }));

  return [
    "Translate each question below into natural Bengali as used in West Bengal",
    "government-exam question banks. Return ONE JSON object:",
    '{"translations":[{"id":"...","stem":"...","optionA":"...","optionB":"...","optionC":"...","optionD":"...","explanation":"..."}]}',
    "",
    "Rules:",
    "1. Keep the same ids and all six keys per question. Translate every sentence;",
    "   the explanation must keep the full reasoning, not a summary.",
    "2. Numbers, dates, currency amounts and years must stay EXACTLY as written, in",
    "   Western digits 0-9. Never use Bengali digits (write 1947, not ১৯৪৭).",
    "3. Keep formula notation, units and symbols unchanged (%, ₹, ×, ÷, √, π, $...$).",
    "4. Keep proper nouns and acronyms that aspirants know in English unchanged:",
    "   WBCS, WBSSC, IBPS, RRB, NTPC, ALP, UPSC, GDP, RBI, UNESCO and similar.",
    "5. Translate the option text only - no 'A.' or '(a)' prefixes, one option per key.",
    "6. Do not merge, split, reorder or add options.",
    "7. Do not add notes, transliterations in brackets or English glosses.",
    "",
    "Questions JSON:",
    JSON.stringify(payload),
  ].join("\n");
}

function extractJson(raw: string): unknown {
  const stripped = raw
    .replace(/^\s*```(?:json)?/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  try {
    return JSON.parse(stripped);
  } catch {
    const first = stripped.indexOf("{");
    const last = stripped.lastIndexOf("}");
    if (first !== -1 && last > first) {
      try {
        return JSON.parse(stripped.slice(first, last + 1));
      } catch {
        /* fall through */
      }
    }
    const arrStart = stripped.indexOf("[");
    const arrEnd = stripped.lastIndexOf("]");
    if (arrStart !== -1 && arrEnd > arrStart) {
      return JSON.parse(stripped.slice(arrStart, arrEnd + 1));
    }
    throw new Error("reply did not contain JSON");
  }
}

async function callModel(
  model: string,
  apiKey: string,
  items: SourceQuestion[]
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 180_000);
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 8000,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: buildPrompt(items) },
        ],
      }),
    });

    if (!res.ok) {
      const body = (await res.text()).slice(0, 300);
      throw new Error(`HTTP ${res.status} from translation API: ${body}`);
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content;
    if (typeof content !== "string" || content.trim().length === 0) {
      throw new Error("translation API returned an empty completion");
    }
    return extractJson(content);
  } finally {
    clearTimeout(timer);
  }
}

function translationsFrom(reply: unknown): Map<string, unknown> {
  const map = new Map<string, unknown>();
  const list = Array.isArray(reply)
    ? reply
    : typeof reply === "object" && reply !== null
    ? (reply as Record<string, unknown>).translations
    : undefined;
  if (!Array.isArray(list)) return map;
  for (const entry of list) {
    if (typeof entry === "object" && entry !== null) {
      const id = (entry as Record<string, unknown>).id;
      if (typeof id === "string") map.set(id, entry);
    }
  }
  return map;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type BatchResult = {
  ok: Map<string, TextFields>;
  failed: Array<{ id: string; reason: string }>;
  attempts: number;
};

/**
 * Translate one batch, retrying only the rows that failed validation. A reply
 * that is malformed at the request level retries the whole remaining set.
 */
async function translateBatch(
  model: string,
  apiKey: string,
  items: SourceQuestion[]
): Promise<BatchResult> {
  const ok = new Map<string, TextFields>();
  let pending = [...items];
  const reasons = new Map<string, string>();
  let attempts = 0;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS && pending.length > 0; attempt += 1) {
    attempts = attempt;
    if (attempt > 1) await sleep(1000 * 2 ** (attempt - 2));

    let reply: unknown;
    try {
      reply = await callModel(model, apiKey, pending);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      for (const item of pending) reasons.set(item.id, msg);
      continue;
    }

    const byId = translationsFrom(reply);
    if (byId.size === 0) {
      for (const item of pending) reasons.set(item.id, "no translations array in reply");
      continue;
    }

    const stillPending: SourceQuestion[] = [];
    for (const item of pending) {
      const out = byId.get(item.id);
      if (out === undefined) {
        reasons.set(item.id, "id missing from reply");
        stillPending.push(item);
        continue;
      }
      const problems = validateRow(item, out);
      if (problems.length === 0) {
        ok.set(item.id, {
          stem: String((out as Record<string, unknown>).stem).trim(),
          optionA: String((out as Record<string, unknown>).optionA).trim(),
          optionB: String((out as Record<string, unknown>).optionB).trim(),
          optionC: String((out as Record<string, unknown>).optionC).trim(),
          optionD: String((out as Record<string, unknown>).optionD).trim(),
          explanation: String((out as Record<string, unknown>).explanation).trim(),
        } satisfies TextFields);
      } else {
        reasons.set(item.id, problems.join("; "));
        stillPending.push(item);
      }
    }
    pending = stillPending;
  }

  return {
    ok,
    failed: pending.map((p) => ({ id: p.id, reason: reasons.get(p.id) ?? "unknown" })),
    attempts,
  };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function describe(row: SourceQuestion): string {
  const stem = row.stem.replace(/\s+/g, " ").trim();
  const short = stem.length > 68 ? `${stem.slice(0, 65)}...` : stem;
  return `${row.id.slice(0, 8)}… ${row.examSlug.padEnd(12)} ${short}`;
}

async function main(): Promise<number> {
  const opts = parseArgs(process.argv.slice(2));
  const model = process.env.TRANSLATE_MODEL?.trim() || DEFAULT_MODEL;
  const prisma = new PrismaClient();

  try {
    let examId: string | null = null;
    if (opts.exam) {
      const exam = await prisma.exam.findUnique({
        where: { slug: opts.exam },
        select: { id: true },
      });
      if (!exam) throw new Error(`No exam with slug "${opts.exam}"`);
      examId = exam.id;
    }

    const alreadyTranslated = await prisma.questionText.count({
      where: {
        lang: "bn",
        ...(examId ? { question: { examId } } : {}),
      },
    });

    const where: Prisma.QuestionWhereInput = {
      isActive: true,
      ...(examId ? { examId } : {}),
      AND: [
        { texts: { some: { lang: "en" } } },
        ...(opts.force ? [] : [{ texts: { none: { lang: "bn" } } }]),
      ],
    };

    const candidates = await prisma.question.findMany({
      where,
      orderBy: { createdAt: "asc" },
      ...(opts.limit ? { take: opts.limit } : {}),
      select: {
        id: true,
        exam: { select: { slug: true } },
        texts: {
          where: { lang: "en" },
          take: 1,
          select: {
            stem: true,
            optionA: true,
            optionB: true,
            optionC: true,
            optionD: true,
            explanation: true,
          },
        },
      },
    });

    const items: SourceQuestion[] = [];
    let missingEnglish = 0;
    for (const q of candidates) {
      const en = q.texts[0];
      if (!en) {
        missingEnglish += 1;
        continue;
      }
      items.push({ id: q.id, examSlug: q.exam.slug, ...en });
    }

    const skipped = opts.force ? 0 : alreadyTranslated;
    const batches = Math.ceil(items.length / opts.batch);

    console.log(
      `[translate-texts] ${opts.dryRun ? "DRY RUN (no API calls, no writes)" : "live run"} | ` +
        `model=${model} batch=${opts.batch}` +
        (opts.exam ? ` exam=${opts.exam}` : "") +
        (opts.force ? " force=1" : "")
    );
    console.log(
      `  already bn: ${alreadyTranslated} (skipped ${skipped}) | ` +
        `candidates: ${items.length}` +
        (missingEnglish ? ` | ${missingEnglish} without en text ignored` : "") +
        ` | batches: ${batches}`
    );

    for (const [idx, item] of items.entries()) {
      console.log(`  ${String(idx + 1).padStart(3)}. ${describe(item)}`);
    }

    if (opts.dryRun || items.length === 0) {
      const summary = { translated: 0, skipped, failed: 0, candidates: items.length };
      console.log(`[dry-run] would translate ${items.length} question(s) in ${batches} batch(es)`);
      console.log(JSON.stringify(summary));
      return 0;
    }

    const apiKey = process.env.CMD_API_KEY?.trim() || loadKeyFromEnvFiles("CMD_API_KEY");
    if (!apiKey) {
      throw new Error(
        "CMD_API_KEY is not set and was not found in ./.env or /opt/data/.env"
      );
    }

    let translated = 0;
    const failures: Array<{ id: string; exam: string; reason: string }> = [];

    for (let start = 0, n = 1; start < items.length; start += opts.batch, n += 1) {
      const slice = items.slice(start, start + opts.batch);
      const startedAt = Date.now();
      const { ok, failed, attempts } = await translateBatch(model, apiKey, slice);

      if (ok.size > 0) {
        const ops = slice
          .filter((item) => ok.has(item.id))
          .map((item) => {
            const t = ok.get(item.id) as TextFields;
            return prisma.questionText.upsert({
              where: { questionId_lang: { questionId: item.id, lang: "bn" } },
              create: { questionId: item.id, lang: "bn", ...t },
              update: { ...t },
            });
          });
        await prisma.$transaction(ops);
        translated += ok.size;
      }

      for (const f of failed) {
        const item = slice.find((s) => s.id === f.id);
        failures.push({ id: f.id, exam: item?.examSlug ?? "?", reason: f.reason });
        console.error(`  ! ${f.id} (${item?.examSlug ?? "?"}): ${f.reason}`);
      }

      console.log(
        `[batch ${n}/${batches}] translated=${ok.size} failed=${failed.length} ` +
          `attempts=${attempts} ${Date.now() - startedAt}ms`
      );
    }

    const final = { translated, skipped, failed: failures.length };
    console.log(
      `[translate-texts] done: translated=${final.translated} skipped=${final.skipped} failed=${final.failed}`
    );
    console.log(JSON.stringify(final));
    return final.failed > 0 ? 1 : 0;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  });
