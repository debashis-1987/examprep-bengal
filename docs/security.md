# Security

This documents the security model as implemented, and the deliberate trade-offs made for a demo-grade application.

## Authentication

- **Passwords** are hashed with bcrypt at cost 10 (`bcrypt.hash(password, 10)`). Plaintext is never stored or logged.
- **Sessions** are opaque 32-byte random tokens (`randomBytes(32).toString("base64url")`). The cookie carries the raw token; the database stores only its SHA-256 hash in `Session.tokenHash`.
  - A leaked database therefore does not hand out usable cookies.
  - Lookup is a single indexed query on `tokenHash`.
- **Cookie flags**: `httpOnly: true`, `sameSite: "lax"`, `secure` in production, `path: "/"`, with an explicit 30-day expiry. This blocks JavaScript access (XSS token theft), limits cross-site sending, and enforces HTTPS in production.
- **Expiry** is checked on every `getCurrentUser()` call; expired sessions are deleted lazily on access.

## Authorization

Two layers, with different responsibilities:

1. **Middleware** (`src/middleware.ts`) — checks only for the presence of the `ep_session` cookie on protected prefixes (`/dashboard`, `/attempts`, `/bookmarks`, `/admin`). Absent → redirect to `/login?next=…`. It does not verify the session or role because middleware runs on the Edge runtime without Prisma.
2. **Server-side guards** — the real boundary:
   - `requireUser()` throws `UNAUTHORIZED` for actions and returns the user.
   - `requireAdminPage()` redirects anonymous users to `/login` and non-admins to `/dashboard`.
   - Admin actions call `requireAdmin()` and throw `FORBIDDEN` unless `role === "ADMIN"`.

### Why page-level guards exist in addition to the layout

Next.js renders a layout and its page **in parallel**. A `redirect()` inside the admin layout does *not* prevent the admin page component from rendering and streaming its output into the RSC payload. During development this was observed as a student receiving admin overview markup on `/admin`.

The fix was to call `requireAdminPage()` at the top of every admin page, before any data is read. With that in place, a student request to `/admin` contains no admin content. This is verified in the test suite ("student blocked from /admin").

## Answer confidentiality

The core integrity requirement of a mock-test platform is that a student cannot read the correct answers during the exam.

- `getAttemptFull()` returns full question data to the **server** component.
- The server component serialises **only** `id`, `body`, `options`, and `subject` into the `TestRunner` client props. It does not pass `correctOption` or `explanation`.
- The runner is a client component, so anything passed to it is visible in the RSC payload / page source. Omitting the answers there is what keeps them secret.
- Correct options and explanations are sent to the browser only on the **result** page, after `status = SUBMITTED`.

The test suite asserts that neither `correctOption` nor any explanation substring appears in the runner HTML.

## Attempt ownership and time enforcement

- `getAttemptFull(attemptId, userId)` filters by both id **and** userId, so another user's attempt resolves to `null` → `notFound()`.
- `saveAnswerAction` verifies `attempt.userId === user.id` and `status === "IN_PROGRESS"` before writing.
- **The deadline is enforced on the server.** `saveAnswerAction` computes `deadline = startedAt + durationMinutes × 60 000` (plus a 30-second grace for clock skew) and rejects late writes with `{ ok: false, reason: "TIME_UP" }`. The client timer is a convenience only; a tampered clock cannot buy extra time.
- `saveAnswerAction` also rejects a `questionId` that is not part of the attempt's test (`reason: "INVALID_QUESTION"`), so a crafted request cannot store answers for foreign questions.
- `submitAttemptAction` grades whatever answers are already stored (late answers were never written), redirects to `/dashboard` if the attempt is not the caller's, and finalises **idempotently**: only an attempt still `IN_PROGRESS` is scored, inside a transaction. A duplicate/concurrent submit updates zero rows and cannot double-score.

Verified by the "server-side time enforcement", "foreign questionId" and "double submit" tests.

## Login hardening

- **Single generic error**: every failed login returns `"Invalid email or password."`. The previous distinct messages ("No account found…" vs "Incorrect password") leaked whether an email existed.
- **Constant-time-ish compare**: a bcrypt comparison always runs, even when the email is unknown, by comparing against a fixed dummy hash. Response timing therefore does not reveal account existence.
- **Throttling**: failed attempts are recorded in the `LoginAttempt` table keyed by `email + ip`; after 5 failures in 15 minutes, further logins return a throttled message and no password check runs. A successful login clears the failure history for that pair.

Verified by the "login error message is identical" tests.

## Input validation

- Every form-backed action parses input through **Zod** (`safeParse`) and returns the first error message. This covers signup, login, and all admin creates.
- Strings are trimmed; emails are lowercased before storage and comparison.
- Numeric fields use `z.coerce.number()` with bounds (duration 1–300, negative marking 0–1, read minutes 1–120).
- React escapes interpolated text, so question/note content cannot inject HTML through normal rendering. The markdown renderer in `components/markdown.tsx` builds React elements (it does **not** use `dangerouslySetInnerHTML`), so note content is likewise escaped.

## Deliberate trade-offs (not production-hardened)

These are conscious simplifications appropriate for a demo; note them before real-world use.

- **Basic login throttling** (5 failures / 15 min per email+IP) is in place; it is per-instance and not a substitute for an edge rate limiter on a multi-node deployment.
- **No CSRF token** — Server Actions are protected by Next.js's own origin/host checks, but there is no explicit CSRF token.
- **No password reset / email verification.**
- **SQLite** — single-node; not suitable for multi-instance deployment without a shared database.
- **Session cleanup** is lazy (on access) rather than scheduled.
- **Role is a plain string**, not an enum, in the schema.

If hardening this for production: add rate limiting (e.g. at the middleware or an API gateway), a CSRF token, email verification, a scheduled session reaper, `SameSite=Strict` where viable, and move to Postgres.
