# Bulk import API

`POST /api/admin/import` imports up to **500 questions per call** into the question bank. It is
intended for scripts and question-bank tooling, not for the browser admin UI.

## Authentication

The endpoint uses its own bearer token — **not** the student/admin session cookie.

```bash
export IMPORT_TOKEN="choose-a-long-random-string"
export IMPORT_TOKEN_LABEL="content-pipeline"   # optional; recorded in the import journal
```

Configure the same value in the server environment (`.env`, your host's secrets, etc.).
`IMPORT_TOKEN_LABEL` is optional; it defaults to `default` and is stored on each `ImportBatch`.

```bash
curl -X POST http://localhost:3000/api/admin/import \
  -H "Authorization: Bearer $IMPORT_TOKEN" \
  -H "Content-Type: application/json" \
  --data @questions.json
```

Requests without a valid `Authorization: Bearer <token>` header are rejected with `401`. The
server never falls back to cookie authentication, and if `IMPORT_TOKEN` is unset the endpoint
returns `500`.

## Request body

```json
{
  "questions": [
    {
      "examSlug": "wbpsc-wbcs",
      "subjectName": "Aptitude",
      "topicPath": "arith.percent",
      "difficulty": "MEDIUM",
      "correct": 1,
      "sourceRef": "WBCS 2023 Prelims",
      "imageUrl": "/questions/train-speed.svg",
      "en": {
        "stem": "A train 150 m long crosses a pole in 15 seconds. What is its speed in km/h?",
        "options": ["32 km/h", "36 km/h", "40 km/h", "45 km/h"],
        "explanation": "Speed = 150/15 = 10 m/s = 10 × 18/5 = 36 km/h."
      },
      "bn": {
        "stem": "১৫০ মিটার লম্বা একটি ট্রেন ১৫ সেকেন্ডে একটি খুঁটি অতিক্রম করে। এর গতিবেগ কত?",
        "options": ["৩২ কিমি/ঘণ্টা", "৩৬ কিমি/ঘণ্টা", "৪০ কিমি/ঘণ্টা", "৪৫ কিমি/ঘণ্টা"],
        "explanation": "গতিবেগ = ১৫০/১৫ = ১০ মি/সে = ৩৬ কিমি/ঘণ্টা।"
      }
    }
  ]
}
```

### Field reference

| Field | Required | Notes |
| --- | --- | --- |
| `examSlug` | yes | Must match an existing `Exam.slug`, e.g. `wbpsc-wbcs` |
| `subjectName` | no | Must match a `Subject.name` **within that exam** |
| `topicPath` | no | Must match a `Topic.path` **within that exam**, e.g. `arith.percent` |
| `difficulty` | no | `EASY`, `MEDIUM` or `HARD`; defaults to `MEDIUM` |
| `correct` | yes | Integer `0`–`3`, mapped to options **A–D** |
| `sourceRef` | no | Free-text provenance, stored on `Question.sourceRef` |
| `imageUrl` | no | Path (`/questions/...`) or `http(s)://` URL, stored on `Question.imageUrl` |
| `en` | yes | `{ stem, options: [4], explanation }` |
| `bn` | no | Same shape; options must be 4 and the block must contain Bengali script |
| `caDigestSlug` | no | Attach the question to a current-affairs digest (existing, or the one in this body) |

### Validation

An item is rejected when:

- `examSlug` is missing/unknown, or `subjectName`/`topicPath` does not belong to that exam;
- `correct` is not an integer in `0`–`3`;
- `en.stem` or `en.explanation` is empty, or `en.options` is not exactly 4 **distinct** non-empty strings;
- `bn` is present but its options are not 4, a field is empty, or it contains no Bengali script (`U+0980–U+09FF`);
- `difficulty` / `imageUrl` / `sourceRef` have the wrong type or shape.

Validation is **all-or-nothing**: if *any* item in a batch is invalid, nothing is written and the
response is `207 Multi-Status` with an `errors` array. A rejected batch is not journaled.

## Current-affairs digests

A batch may also carry the day's digest, written in the same call as its quiz:

```json
{
  "digest": {
    "slug": "ca-2026-12-08",
    "examSlug": "wbssc-ssc",
    "title": "Current affairs — 8 December 2026",
    "titleBn": "সাম্প্রতিক ঘটনাবলি — ৮ ডিসেম্বর ২০২৬",
    "summary": "One-line summary (≤ 400 chars).",
    "summaryBn": "এক লাইনের সারাংশ।",
    "content": "Markdown body",
    "contentBn": "মার্কডাউন মূল লেখা",
    "readMinutes": 5,
    "publishedAt": "2026-12-08T01:00:00Z",
    "headlines": [
      {
        "date": "2026-12-08",
        "title": "RBI holds the repo rate at 5.50 per cent",
        "titleBn": "আরবিআই রেপো রেট ৫.৫০ শতাংশে অপরিবর্তিত",
        "summary": "Optional one-liner",
        "summaryBn": "ঐচ্ছিক এক লাইন",
        "url": "https://rbi.org.in/…",
        "source": "RBI"
      }
    ]
  },
  "questions": [{ "examSlug": "wbssc-ssc", "caDigestSlug": "ca-2026-12-08", "…": "…" }]
}
```

Rules, because a digest is presented to students as fact:

- `slug` is lowercase letters/digits/hyphens; the digest is upserted by slug, so re-publishing a
  day **updates** it rather than creating a second copy.
- `title`, `summary`, `content` are required; `titleBn`, `summaryBn`, `contentBn` are optional but
  must contain Bengali script when present. A missing Bengali field falls back to English on the
  page (`lang="en"`, no `.bn` class), so it never renders as Bengali.
- `headlines` is required, 1–15 items, and **every headline needs an `url`** — a digest line
  without a source is rejected. `date` is `YYYY-MM-DD` when present.
- `publishedAt` defaults to now. `readMinutes` is 1–30.
- `caDigestSlug` must name the digest in this body or an existing `CA_DIGEST` note.
- A batch may carry the digest alone (`questions` omitted or `[]`); `digest.examSlug` is resolved
  independently of the questions' exams. A slug that already belongs to a non-digest note is
  refused, and re-posting a question that another digest already links leaves it where it is
  (reported in `skipped` as `question is linked to another digest`).
- Any digest validation failure returns `400 {error, problems}` and **nothing** is written,
  questions included. Question validation failures behave as described above.

The digest lands on `/current-affairs`, `/current-affairs/<slug>`, `/current-affairs/rss.xml` and
in `sitemap.xml` as soon as it is published. Questions that already exist (same `stemHash`) are
re-linked to the digest instead of being duplicated.

## Idempotency

Each question stores

```
Question.stemHash = sha1(normaliseStem(en.stem))
```

with a **unique** index. `normaliseStem` is:

1. Unicode NFC;
2. collapse all runs of whitespace to one space;
3. trim;
4. lowercase.

Posting the same English stem again is a no-op: the item is reported in `skipped` with reason
`duplicate stem`. Duplicates *within* the same batch are also skipped.

## Response

Success (`200`):

```json
{
  "inserted": 3,
  "skipped": [],
  "errors": []
}
```

Second identical import (`200`):

```json
{
  "inserted": 0,
  "skipped": [
    { "index": 0, "reason": "duplicate stem" },
    { "index": 1, "reason": "duplicate stem" },
    { "index": 2, "reason": "duplicate stem" }
  ],
  "errors": []
}
```

Invalid batch (`207`) — nothing inserted:

```json
{
  "inserted": 0,
  "skipped": [],
  "errors": [
    { "index": 0, "reason": "en.options must contain exactly 4 options" },
    { "index": 1, "reason": "en.options must be 4 distinct values" }
  ]
}
```

| Status | Meaning |
| --- | --- |
| `200` | Batch accepted; check `inserted` / `skipped` |
| `207` | One or more items failed validation; nothing was inserted |
| `400` | Malformed JSON, missing `questions` array, an invalid `digest`, or more than 500 items |
| `401` | Missing or invalid bearer token |
| `500` | `IMPORT_TOKEN` is not configured on the server |

## Journal

Every accepted batch writes an `ImportBatch` row: `tokenLabel`, `total`, `inserted`, `skipped`
and `createdAt`. The last eight batches are shown on the admin overview at `/admin`.

## Images

Images are stored as `Question.imageUrl` and served from `public/questions/`. You can:

- paste an existing path or absolute URL into the admin question form; or
- use **Upload image** there, which `POST`s to `/api/admin/upload` (admin cookie auth) and
  writes the file to `public/questions/` (PNG, JPEG, WebP or GIF, ≤ 5 MB).

The runner and the post-submission result page render the image above the options.

## Study notes — `POST /api/admin/notes`

Editorial notes travel on their own endpoint, not through the question import: that route is
all-or-nothing for a 500-question batch, and a note payload must never be able to reject it.

```json
{
  "notes": [{
    "examSlug": "rrb-ntpc",
    "subjectName": "General Awareness",
    "slug": "ntpc-average-core-concepts",
    "title": "Averages — core concepts and shortcuts",
    "titleBn": "গড় — মূল ধারণা ও শর্টকাট",
    "summary": "40–400 characters",
    "summaryBn": "…",
    "content": "markdown, ≥ 600 characters, must contain at least one http(s) source URL",
    "contentBn": "markdown, ≥ 500 characters, must contain Bengali script",
    "readMinutes": 6
  }]
}
```

- Same bearer token as the question import (`IMPORT_TOKEN`), `401` without it.
- Upsert by `slug`; `inserted`/`updated` in the response. Re-running a note is safe.
- A slug owned by a `CA_DIGEST` is refused — the digest body belongs to another pipeline.
- Every note must cite a source URL inside its markdown (a `## Sources` section). A note with no
  citation is rejected, the same rule the question bank uses.
- When `ep_lang=bn` and a real Bengali body exists, the page renders `contentBn`/`titleBn` with
  `lang="bn"`; an English fallback never carries the Bengali font or attribute.

