# Data model

The schema lives in [`prisma/schema.prisma`](../prisma/schema.prisma) and targets SQLite. The models cover users, bilingual content, imports, and exam attempts.

## Entity relationships

```
User ──< Session
 │
 ├──< TestAttempt ──< Answer >── Question
 │
 └──< Bookmark >── Question

Exam ──< Subject ──< Question
 │                    │
 ├──< Question        │
 ├──< Test ──< TestQuestion >── Question
 │      │
 │      └──< TestAttempt
 │
 └──< Note >── Subject
```

- One **Exam** has many **Subjects**, **Questions**, **Tests**, and **Notes**.
- A **Question** belongs to one Exam and optionally one Subject; it is reused across Tests through **TestQuestion**.
- A **TestAttempt** belongs to one User and one Test, and owns many **Answers** (one per question answered).
- **Bookmark** is a unique (User, Question) pair.

## Models

### User

| Field | Type | Notes |
| --- | --- | --- |
| `id` | String (cuid) | Primary key |
| `email` | String | Unique; lowercased at signup |
| `name` | String | Display name |
| `passwordHash` | String | bcrypt hash, cost 10 |
| `role` | String | `STUDENT` (default) or `ADMIN` |
| `createdAt` | DateTime | |

Relations: `sessions`, `attempts`, `bookmarks`.

### Session

Server-side session record. The cookie holds the raw token; only its SHA-256 hash is stored.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | String | |
| `tokenHash` | String | Unique SHA-256 of the cookie token |
| `userId` | String | FK → User (cascade delete) |
| `expiresAt` | DateTime | 30 days from creation |
| `createdAt` | DateTime | |

Indexed on `userId`.

### Exam

| Field | Type | Notes |
| --- | --- | --- |
| `slug` | String | Unique URL segment (e.g. `wbpsc-wbcs`) |
| `name` | String | Full name |
| `shortName` | String | e.g. `WBCS` |
| `category` | String | `PSC`, `SSC`, `BANKING`, or `RAILWAY` |
| `description` | String | |
| `accent` | String | UI colour hint |

Relations: `subjects`, `questions`, `tests`, `notes`, `topics`, `stages`.

### Topic

Hierarchical topic tree, scoped to an exam. `path` is a dotted key (e.g. `arith.percent`) that a child derives from its parent's path. Both `slug` and `path` are unique per exam.

| Field | Type | Notes |
| --- | --- | --- |
| `examId` | String? | FK → Exam (cascade); null = global topic |
| `parentId` | String? | FK → Topic, self-relation (set null on delete) |
| `slug` | String | Unique per `[examId, slug]` |
| `nameEn` / `nameBn` | String | Bilingual display name |
| `path` | String | Dotted path, unique per `[examId, path]` |
| `order` | Int | Display order |
| `weight` | Int | Selection weight for auto-built mocks (higher = picked first) |

### ExamStage

The real exam pattern for one stage of an exam (e.g. *WBSSC Group C*). Tests created from a stage inherit its duration and negative marking.

| Field | Type | Notes |
| --- | --- | --- |
| `examId` | String | FK → Exam (cascade) |
| `name` | String | e.g. `WBSSC Group C` |
| `durationMinutes` | Int | Timer length |
| `totalQuestions` | Int | Paper size |
| `marksPerQuestion` | Float | Default 1 |
| `negativeMarking` | Float | e.g. `0`, `0.25`, `1/3` |
| `sectionsJson` | String (TEXT) | JSON array of `{ name, questions }` |

### Subject

Belongs to one Exam; unique per `[examId, name]`.

| Field | Type | Notes |
| --- | --- | --- |
| `examId` | String | FK → Exam (cascade) |
| `name` | String | e.g. `Indian Polity` |

### Question

Taxonomy and answer metadata. Bilingual text lives in **QuestionText**.

| Field | Type | Notes |
| --- | --- | --- |
| `examId` | String | FK → Exam (cascade) |
| `subjectId` | String? | FK → Subject (set null on delete) |
| `topicId` | String? | FK → Topic (set null on delete) |
| `correctOption` | String | `A` \| `B` \| `C` \| `D` |
| `difficulty` | String | `EASY` \| `MEDIUM` \| `HARD` |
| `imageUrl` | String? | Path under `public/questions` or absolute URL |
| `sourceRef` | String? | Provenance from bulk import |
| `stemHash` | String? | Unique SHA-1 of the normalised English stem (import idempotency) |
| `isActive` | Boolean | Default `true`. Soft-delete flag: deactivating a question keeps all past `Answer` rows and results intact |
| `caDigestId` | String? | Optional link to the `CA_DIGEST` note this question belongs to |
| `createdAt` | DateTime | |

Relations: `texts`, `testLinks`, `answers`, `bookmarks`. Indexed on `examId`, `subjectId`, `topicId` and `isActive`.

### QuestionText

One row per language. Unique on `[questionId, lang]`; the runner falls back to English when a Bengali row is absent.

| Field | Type | Notes |
| --- | --- | --- |
| `questionId` | String | FK → Question (cascade) |
| `lang` | String | `en` \| `bn` |
| `stem` | String | Question text |
| `optionA`..`optionD` | String | Four options |
| `explanation` | String | Shown only after submission |

### Test

A timed mock. `published` controls visibility to students.

| Field | Type | Notes |
| --- | --- | --- |
| `examId` | String | FK → Exam (cascade) |
| `title` / `description` | String | |
| `durationMinutes` | Int | Timer length |
| `marksPerQuestion` | Float | Default 1 |
| `negativeMarking` | Float | Default 0.25 |
| `published` | Boolean | Default true |

### TestQuestion

Join table preserving question order within a test.

| Field | Type | Notes |
| --- | --- | --- |
| `testId` / `questionId` | String | FKs (cascade) |
| `order` | Int | Display order |

Unique on `[testId, questionId]`.

### TestAttempt

One sitting of a Test by a User.

| Field | Type | Notes |
| --- | --- | --- |
| `userId` / `testId` | String | FKs (cascade) |
| `status` | String | `IN_PROGRESS` \| `SUBMITTED` |
| `startedAt` | DateTime | |
| `submittedAt` | DateTime? | |
| `score` | Float | Computed on submit |
| `maxScore` | Float | |
| `correct` / `wrong` / `unattempted` | Int | Counts |

Indexed on `userId` and `testId`.

### Answer

A single response within an attempt. Unique per `[attemptId, questionId]` so saves upsert cleanly.

| Field | Type | Notes |
| --- | --- | --- |
| `attemptId` / `questionId` | String | FKs (cascade) |
| `selectedOption` | String? | Null = cleared |
| `markedForReview` | Boolean | |
| `timeSpentSec` | Int | Reserved for future analytics |

### Note

Study material rendered as markdown, or a current-affairs digest.

| Field | Type | Notes |
| --- | --- | --- |
| `examId` | String | FK → Exam (cascade) |
| `subjectId` | String? | FK → Subject (set null) |
| `slug` | String | Unique; generated from exam slug + title |
| `title` / `summary` / `content` | String | `content` is markdown |
| `readMinutes` | Int | Estimated reading time for study notes |
| `kind` | String | `NOTE` (default), `CA_DIGEST`, `REVISION_CARD` |
| `headlinesJson` | String | For `CA_DIGEST`: JSON array of `{ date, title, summary? }` |
| `publishedAt` | DateTime? | Digest publish date (also used for slug + ordering) |
| `updatedAt` | DateTime | `@updatedAt` |

Only `kind = "NOTE"` rows appear in `/notes`, exam note lists and admin notes.
`CA_DIGEST` rows render at `/current-affairs` and `/current-affairs/[slug]`;
their linked questions are the `Question` rows whose `caDigestId` points here.

### DailyQuiz / DailyPick / WeeklyMock (engagement layer)

Built by `scripts/build-daily.ts` and `scripts/build-weekly-mock.ts`.

| Model | Key fields | Uniqueness |
| --- | --- | --- |
| `DailyQuiz` | `examId`, `date` (UTC midnight), `testId` | `(examId, date)`; `testId` unique |
| `DailyPick` | `examId`, `questionId`, `date` | `(examId, questionId, date)` — global 30-day "seen it" log |
| `WeeklyMock` | `examId`, `isoYear`, `isoWeek`, `testId`, `stageId?` | `(examId, isoYear, isoWeek)`; `testId` unique |
| `UserStreak` | `userId`, `currentDays`, `longestDays`, `lastActiveDate` | `userId` unique |

`DailyQuiz.testId` / `WeeklyMock.testId` point at an auto-created `Test`; the
unique constraints make the builders idempotent. `UserStreak` increments at
most once per UTC day (on submitting a daily quiz or weekly mock).

### Bookmark

| Field | Type | Notes |
| --- | --- | --- |
| `userId` / `questionId` | String | FKs (cascade) |
| `createdAt` | DateTime | |

Unique on `[userId, questionId]`, which makes double-bookmarking a no-op at the database level.

### ImportBatch

Journal row written by a successful bulk import (`POST /api/admin/import`). See [import-api.md](./import-api.md).

| Field | Type | Notes |
| --- | --- | --- |
| `tokenLabel` | String | `IMPORT_TOKEN_LABEL`, else `default` |
| `total` | Int | Questions sent |
| `inserted` | Int | Questions created |
| `skipped` | Int | Duplicate stems skipped |
| `createdAt` | DateTime | |

Invalid (all-or-nothing rejected) batches are not journaled.

### LoginAttempt

Audit/rate-limit row written on every login attempt (success or failure).

| Field | Type | Notes |
| --- | --- | --- |
| `email` | String | Lowercased email tried |
| `ip` | String | `x-forwarded-for` / `x-real-ip`, else `unknown` |
| `succeeded` | Boolean | Whether the credentials were correct |
| `createdAt` | DateTime | |

Indexed on `[email, ip, createdAt]`. Used to throttle after 5 failures per email+IP in 15 minutes; cleared on a successful login.

## Translating missing Bengali texts

The seed only creates English `QuestionText` rows, and the runner falls back to English when a `bn` row is missing — so Bengali users silently see English until the rows exist. `scripts/translate-texts.ts` fills that gap by translating the English row (stem + four options + explanation) with the Command Code OpenAI-compatible endpoint and upserting one `bn` row per question.

```bash
npm run texts:translate -- --dry-run                 # show the plan, no API calls, no writes
npm run texts:translate -- --exam wbpsc-wbcs --limit 3
npm run texts:translate -- --batch 5                 # 5 questions per request (default 10, max 25)
npm run texts:translate -- --force                   # re-translate rows that already have bn
```

| Flag | Meaning |
| --- | --- |
| `--batch <n>` | Questions per API request. Default `10`, capped at `25`. |
| `--limit <n>` | Process at most `n` candidate questions (applied after the skip filter). |
| `--exam <slug>` | Restrict to one exam, e.g. `wbpsc-wbcs`, `rrb-group-d`. |
| `--force` | Also re-translate questions that already have a `bn` row (upsert overwrites). |
| `--dry-run` | Print what would be translated. No API calls, no writes, no key needed. |

Environment: `CMD_API_KEY` (falling back to `/opt/data/.env` — never logged or committed) and `TRANSLATE_MODEL` (default `deepseek/deepseek-v4.1-flash`).

Behaviour worth knowing:

- **Idempotent.** Questions with a `bn` row are excluded unless `--force`; re-running after a partial failure only redoes the remaining questions.
- **All-or-nothing per row.** A reply is written only if every field is present and non-empty, the stem is at least 40% Bengali codepoints (same check on options/explanations that carry real prose), numbers, currency, `$…$` formulas and symbols like `₹ / × / √ / π` appear verbatim, and all four options survive distinct.
- **Retries.** A batch is retried up to 3 times with exponential backoff, retrying only the rows that failed validation; rows that still fail are skipped and the run continues.
- **Writes.** One `upsert` on `(questionId, lang)` per validated row, inside a transaction per batch, so a crash mid-batch leaves no half-written batch.
- **Exit code.** `0` when everything succeeded, `1` if any question failed after retries — cron/CI notices while the successful rows stay committed. The last stdout line is machine-readable: `{"translated":N,"skipped":N,"failed":N}`.

## Cascade behaviour

Deleting an Exam cascades to its Subjects, Questions, Tests, and Notes. Deleting a Test cascades its TestQuestions and TestAttempts. Deleting a User cascades Sessions, Attempts, and Bookmarks. Deleting a Subject sets `subjectId` to null on Questions and Notes so content is preserved.

Questions are **soft-deleted** (`isActive = false`) when they have been used in a test, so past `Answer` rows and results remain valid; only never-used questions are hard-deleted.

## Seeding

`prisma/seed.ts` is **upsert-only**: it never deletes users, attempts or answers, and is therefore safe to re-run against a populated database. It refuses to run when `NODE_ENV=production` unless `SEED_FORCE=1` is set. It loads `prisma/seed-data.ts`:

- 6 exams (WBCS, WBSSC, IBPS + three Railway tracks: NTPC, Group D, ALP)
- 12 questions each for the original 3, 6 each for the Railway tracks (54 total)
- Topic trees and 6 exam stages (WBSSC C/D, WBPSC Clerkship, three RRB stages)
- 3 tests per original exam, 1 per Railway exam
- 2–3 notes per original exam, 1 per Railway exam
- 2 users (admin + demo student)

Run with `npm run db:seed`; reset everything with `npm run db:reset`.
