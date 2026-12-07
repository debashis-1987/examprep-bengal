# Data model

The schema lives in [`prisma/schema.prisma`](../prisma/schema.prisma) and targets SQLite. Eleven models cover users, content, and exam attempts.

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
| `category` | String | `PSC`, `SSC`, or `BANKING` |
| `description` | String | |
| `accent` | String | UI colour hint |

### Subject

Belongs to one Exam; unique per `[examId, name]`.

| Field | Type | Notes |
| --- | --- | --- |
| `examId` | String | FK → Exam (cascade) |
| `name` | String | e.g. `Indian Polity` |

### Question

| Field | Type | Notes |
| --- | --- | --- |
| `examId` | String | FK → Exam (cascade) |
| `subjectId` | String? | FK → Subject (set null on delete) |
| `body` | String | The question text |
| `optionA`..`optionD` | String | Four options |
| `correctOption` | String | `A` \| `B` \| `C` \| `D` |
| `explanation` | String | Shown only after submission |
| `difficulty` | String | `EASY` \| `MEDIUM` \| `HARD` |
| `createdAt` | DateTime | |

Indexed on `examId` and `subjectId`.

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

Study material rendered as markdown.

| Field | Type | Notes |
| --- | --- | --- |
| `examId` | String | FK → Exam (cascade) |
| `subjectId` | String? | FK → Subject (set null) |
| `slug` | String | Unique; generated from exam slug + title |
| `title` / `summary` / `content` | String | `content` is markdown |
| `readMinutes` | Int | Estimated reading time |
| `updatedAt` | DateTime | `@updatedAt` |

### Bookmark

| Field | Type | Notes |
| --- | --- | --- |
| `userId` / `questionId` | String | FKs (cascade) |
| `createdAt` | DateTime | |

Unique on `[userId, questionId]`, which makes double-bookmarking a no-op at the database level.

## Cascade behaviour

Deleting an Exam cascades to its Subjects, Questions, Tests, and Notes. Deleting a Test cascades its TestQuestions and TestAttempts. Deleting a User cascades Sessions, Attempts, and Bookmarks. Deleting a Subject sets `subjectId` to null on Questions and Notes so content is preserved.

## Seeding

`prisma/seed.ts` wipes all tables in dependency order, then loads `prisma/seed-data.ts`:

- 3 exams (WBCS, WBSSC, IBPS)
- 12 questions each (36 total) with explanations and difficulty
- 3 tests per exam (9 total)
- 2–3 notes per exam (8 total)
- 2 users (admin + demo student)

Run with `npm run db:seed`; reset everything with `npm run db:reset`.
