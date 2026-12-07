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

### Validation

An item is rejected when:

- `examSlug` is missing/unknown, or `subjectName`/`topicPath` does not belong to that exam;
- `correct` is not an integer in `0`–`3`;
- `en.stem` or `en.explanation` is empty, or `en.options` is not exactly 4 **distinct** non-empty strings;
- `bn` is present but its options are not 4, a field is empty, or it contains no Bengali script (`U+0980–U+09FF`);
- `difficulty` / `imageUrl` / `sourceRef` have the wrong type or shape.

Validation is **all-or-nothing**: if *any* item in a batch is invalid, nothing is written and the
response is `207 Multi-Status` with an `errors` array. A rejected batch is not journaled.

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
| `400` | Malformed JSON, missing `questions` array, or more than 500 items |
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
