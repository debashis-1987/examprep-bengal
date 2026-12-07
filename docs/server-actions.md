# Server actions reference

All mutations live in `src/app/actions/` and are marked `"use server"`. They run on the server only; the client never imports their implementation, just references the action.

Two calling conventions are used:

- **Form actions** — signature `(prevState, formData)`, used with `useFormState` in client forms. They return a state object `{ error? , success? }` instead of throwing.
- **Direct actions** — plain arguments, called from client event handlers or other server code. They may `redirect()` or return a small result object.

## Authentication — `src/app/actions/auth.ts`

### `signupAction(prev, formData)`

Validates `name`, `email`, `password` with Zod (name ≥ 2, valid email lowercased, password ≥ 6). Rejects duplicate emails with a friendly message. Hashes the password with bcrypt (cost 10), creates the user, opens a session, and redirects to `/dashboard`.

Errors: invalid fields, email already exists.

### `loginAction(prev, formData)`

Validates email/password presence, looks up the user, compares with `bcrypt.compare`. On success opens a session and redirects to `/dashboard`.

Errors: no account, incorrect password. The two messages are intentionally distinct for usability; this is a demo-grade trade-off (see security notes).

### `logoutAction()`

Deletes the session row for the current cookie token (ignoring errors), clears the cookie, and redirects to `/`.

## Test-taking — `src/app/actions/tests.ts`

Every action here starts with `requireUser()`; unauthenticated calls throw `UNAUTHORIZED`.

### `startAttemptAction(testId)`

- Loads the test; redirects to `/exams` if missing.
- Reuses the user's latest `IN_PROGRESS` attempt for that test if one exists, otherwise creates a new attempt with `maxScore = questions × marksPerQuestion`.
- Redirects to `/attempts/{id}`.

This "resume" behaviour is what makes the dashboard's *Resume test* link work and prevents duplicate in-progress attempts from repeated clicks.

### `saveAnswerAction({ attemptId, questionId, selectedOption, markedForReview, timeSpentSec })`

- Verifies the attempt belongs to the caller and is still `IN_PROGRESS`; otherwise returns `{ ok: false, reason: "NOT_FOUND" }`.
- **Server-side deadline**: rejects when `now > startedAt + durationMinutes × 60 000 + 30s grace` with `{ ok: false, reason: "TIME_UP" }`. The client timer is cosmetic; the server is authoritative.
- **Question membership**: rejects a `questionId` not in the attempt's test with `reason: "INVALID_QUESTION"`, and an out-of-range option with `reason: "BAD_INPUT"`.
- Upserts the `Answer` row (unique on `[attemptId, questionId]`), so repeated saves are idempotent. `timeSpentSec` is clamped to `0..86 400`.
- Returns `{ ok: true }` on success.

The decision logic lives in `src/lib/attempt-rules.ts` (`checkSaveAnswer`) and the DB write in `src/lib/test-service.ts` (`saveAnswerToAttempt`), so it is unit-testable and shared with the verification suite. The runner keeps a per-question save state (`saving | saved | failed`), retries failures with exponential backoff (max 3), flushes pending saves before submitting, and ignores out-of-order responses so only the latest selection wins.

### `submitAttemptAction(attemptId)`

- Loads the attempt with its answers and the test's questions.
- Redirects to `/dashboard` if the attempt is not the caller's; redirects to the result page if already submitted.
- Scores with `scoreAttempt()` (see [scoring](#scoring)) and finalises **idempotently in a transaction**: only an attempt still `IN_PROGRESS` is updated (`updateMany … where status = IN_PROGRESS`), so a duplicate/concurrent submit cannot double-score. Grades whatever answers are stored — it never extends the deadline.
- Redirects to `/attempts/{id}/result`.

### `toggleBookmarkAction(questionId)`

Toggles a bookmark for the current user and revalidates `/bookmarks`. Returns `{ bookmarked: boolean }`. The unique constraint prevents duplicates.

## Admin — `src/app/actions/admin.ts`

Every action begins with `requireAdmin()`, which wraps `requireUser()` and throws `FORBIDDEN` unless `role === "ADMIN"`. Forms additionally rely on the page-level `requireAdminPage()` guard, but the action check is the real security boundary.

### Questions

- `createQuestionAction(prev, formData)` — validates the full question (body, four options, correct option, explanation, difficulty, optional topic) and creates it. Revalidates `/admin/questions`.
- `updateQuestionAction(prev, formData)` — updates an existing question's exam/subject/topic/answer/difficulty and its English text, then upserts a Bengali `QuestionText(questionId, 'bn')` row **only when all six Bengali fields are filled**. A partially filled Bengali form is rejected; a fully empty one leaves any existing translation untouched. Revalidates the list and the edit page.
- `deleteQuestionAction(formData)` — soft-deletes when the question has been used in any test (`isActive = false`, preserving past answers/results); hard-deletes only questions that were never used. `restoreQuestionAction(formData)` flips `isActive` back.

### Tests

- `createTestAction(prev, formData)` — validates title/duration/negative marking, requires at least one selected question, creates the test, then bulk-inserts `TestQuestion` rows preserving selection order. When an `ExamStage` is selected it inherits that stage's `durationMinutes`, `negativeMarking` and `marksPerQuestion`, overriding the posted values so the paper keeps the real pattern.
- `deleteTestAction(formData)` — deletes by id.
- `toggleTestPublishAction(formData)` — flips `published` and redirects back to the list.

### Notes

- `createNoteAction(prev, formData)` — validates title/summary/content/read minutes, generates a unique slug as `{examSlug}-{slugify(title)}`, appending `-1`, `-2` … on collision. Revalidates both the admin list and the public `/notes`.
- `deleteNoteAction(formData)` — deletes by id and revalidates both.

## Scoring

`src/lib/scoring.ts` exposes one pure function, used by both the submit action and the tests:

```ts
scoreAttempt(questions, answers, marksPerQuestion, negativeMarking): {
  score, maxScore, correct, wrong, unattempted, accuracy
}
```

Rules:

- Unanswered → `unattempted`, no penalty.
- Correct → `+marksPerQuestion`.
- Wrong → `−negativeMarking`.
- `score` is rounded to two decimals.
- `accuracy` = correct ÷ (correct + wrong), 0 when nothing was attempted.

Because it is pure and has no Prisma dependency, it is easy to unit test and is reused verbatim on submit.
