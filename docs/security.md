# Security

The security model as implemented today, plus the trade-offs that remain. It is written against the
current code (Next 16, Postgres in production, Vercel + Neon as a second deployment), not against the
demo the project started as.

## Authentication

- **Passwords** are hashed with bcrypt at **cost 12** (`BCRYPT_COST` in `src/lib/credentials.ts`).
  `bcrypt.compare()` reads the cost from the stored hash, so accounts created at the old cost 10 keep
  working; they are upgraded only when the password is next set. Plaintext is never stored or logged.
- **Email verification** — signup mails a single-use token (`EmailToken`, 24 h) whose link hits
  `/api/verify-email`. That route handler consumes the token, stamps `User.emailVerifiedAt` and
  creates the session, because a page render cannot set cookies. Signup itself never signs the user
  in, so the response is identical whether or not the address already existed.
- **Password reset** — `forgotPasswordAction` mails a single-use, 1-hour `RESET` token. Setting a new
  password **invalidates every session for that user** (all `Session` rows are deleted), so a stolen
  cookie dies with the reset.
- **Sessions** are opaque 32-byte random tokens. The cookie carries the raw token; the database
  stores only its SHA-256 hash in `Session.tokenHash`, so a database leak does not hand out usable
  cookies. Lookup is one indexed query.
- **Cookie flags**: `httpOnly`, `sameSite=lax`, `secure` in production, `path=/`, 30-day expiry.
- **Expiry** is checked on every `getCurrentUser()`; expired rows are deleted lazily on access, and
  successful logins also reap `login_attempt` rows older than 24 h and expired sessions.

## Authentication throttling

All counters live in the database, so they behave identically on one container and on twenty
serverless instances (an in-process `Map` does not).

| Flow | Limit | Key | Table |
|---|---|---|---|
| Login | 5 failures / 15 min | email + IP | `LoginAttempt` |
| Login | 30 failures / 15 min | email across **all** IPs | `LoginAttempt` |
| Signup | 5 / hour | client IP | `ActionThrottle` |
| Password reset request | 4 / hour | client IP | `ActionThrottle` |

The per-email login cap is what stops a distributed guess against one account; without it, rotating
the address gives unlimited attempts. Its cost is a lockout: 30 wrong passwords spread over many IPs
block a real user for 15 minutes. That trade-off is deliberate and the cap is tuned high for it.

**Client IP trust.** `clientIp()` (`src/lib/client-ip.ts`) reads `X-Real-IP` first (which nginx
overwrites with `$remote_addr`) and otherwise the **last** `X-Forwarded-For` hop — never the first,
which is whatever the caller chose to send. This is only meaningful when the app is not directly
reachable: `docker-compose.prod.yml` publishes the port on `127.0.0.1` only, and Vercel terminates TLS
itself.

## Authorization

Two layers:

1. **Middleware** (`src/middleware.ts`) — presence of the `ep_session` cookie on protected prefixes
   (`/dashboard`, `/attempts`, `/bookmarks`, `/admin`), and a 404 for `/_next/image` (unused, and an
   attack surface in several advisories). It does not verify the session or role: middleware runs on
   the Edge runtime without Prisma.
2. **Server-side guards** — the real boundary:
   - `requireUser()` throws `UNAUTHORIZED`; `requireAdminPage()` redirects anonymous users to
     `/login` and non-admins to `/dashboard`; admin actions call `requireAdmin()`.
   - Every admin page calls `requireAdminPage()` itself. Next renders a layout and its page in
     parallel, so a redirect inside the admin layout does **not** stop the page from streaming; a
     student has received admin markup during development because of exactly that.

## Answer confidentiality

- `getAttemptFull()` returns full question data to the **server** component.
- The server component serialises only `id`, `stem`, `options`, `subject` (and, when a second
  language exists, that language's text) into the `TestRunner` client props. `correctOption` and
  `explanation` are never passed to a client component during the test.
- Correct options and explanations reach the browser only on the `/result` page, after
  `status = SUBMITTED`.
- The suite asserts that neither `correctOption` nor an explanation substring appears in the runner
  HTML.

## Attempts: ownership, time and concurrency

- `getAttemptFull(attemptId, userId)` filters by id **and** userId; another user's attempt resolves to
  `null` → `notFound()`.
- **The deadline is enforced on the server**: `startedAt + ruleDurationMinutes × 60 000` plus a
  30-second grace. The client timer is a convenience; a tampered clock buys nothing.
- Answers are graded under the rules **snapshotted onto the attempt** when it started
  (`ruleDurationMinutes`, `ruleMarksPerQuestion`, `ruleNegativeMarking`). Editing a test afterwards
  cannot rewrite an old result.
- `saveAnswerToAttempt` opens its transaction with a conditional UPDATE of the attempt row, which
  takes a row lock, so a submit cannot finalise between its status check and its write.
- `submitAttempt` claims the transition **first** (`UPDATE … WHERE status = 'IN_PROGRESS'`, count 0
  means someone else won) and only then reads answers and grades. Under READ COMMITTED a plain
  SELECT would take no lock, leaving a window where an answer committed between the read and the
  finalise and was silently dropped. Idempotent: a duplicate or concurrent submit transitions
  nothing and cannot double-score.

## Uploads

- Admin image uploads accept png/jpeg/webp/gif/svg only, and the **magic bytes** must agree with the
  declared MIME type (`415` otherwise); the filename is generated, never taken from the client.
- Bytes go to S3-compatible object storage when configured (Neon Object Storage in the Vercel
  deployment) and to a Docker volume otherwise. A read-only deployment without storage refuses the
  upload with a 501 rather than storing a URL that will 404.
- `/questions/[...file]` serves from the disk and falls back to a server-side `GetObject`: the bucket
  is never public, there is no CORS, no path traversal (no `..`, no nested paths, no dotfiles), a
  fixed content-type allow-list, `nosniff`, and a sandboxing CSP for SVG.

## Public endpoints

- `GET /api/health` reports `status`, `db`, `sha`, `uptimeSec` and `latencyMs`. On failure it logs the
  driver error server-side and returns **`error: "database unavailable"`** — a raw driver message can
  name the host, the user or the port, and this endpoint is public.
- `POST /api/reports` (anonymous question reports) keys the reporter on `sha256(ip|REPORT_SALT)` for
  anonymous users and on the user id for signed-in ones. Three **distinct** keys hide the question.
  Flood guard: 20 reports/hour per reporter, counted from `QuestionReport` rows.
  `REPORT_SALT` should be set in every environment; without it the code derives a stable value from a
  secret the deployment already has and logs an error in production. A per-process random salt (what
  this used to do) would let one reporter mint unlimited distinct keys on a serverless platform, and
  would break the duplicate check across instances.
- `GET /api/admin/*` and `POST /api/admin/*` require `Authorization: Bearer $IMPORT_TOKEN`, compared
  in constant time.

## Input validation

- Every form action parses with **Zod** and returns the first issue. Zod v4: `error.issues`, not the
  removed `error.errors`.
- Strings are trimmed; emails are lowercased before storage and comparison.
- Numeric fields use `z.coerce.number()` with bounds (duration 1–300, negative marking 0–1, read
  minutes 1–120).
- React escapes interpolated text, and `components/markdown.tsx` builds React elements (no
  `dangerouslySetInnerHTML`), so note content cannot inject HTML. Its link allow-list rejects
  protocol-relative `//host` URLs as well as `javascript:`.

## Transport and headers

- nginx (VPS) and `next.config.mjs` both emit: HSTS, `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`.
- No CSP yet: Next injects inline bootstrap scripts, and a wrong policy fails silently. The plan is
  report-only first, tighten from evidence.
- `/_next/image` is refused: nothing in the app uses `next/image`, and several 2026 advisories are
  RCE/DoS inside that endpoint. nginx returns 404 on the VPS; `images.unoptimized` makes Next itself
  answer 400 on Vercel (a cached entry from an older deployment may still serve for a while); the
  proxy answers 404 on any host without a fronting proxy. Requests with a remote `url=` are rejected
  outright, so the endpoint cannot be used as an SSRF probe.
- `images: { unoptimized: true }` keeps the optimiser out of the build entirely.
- The legacy host sends `X-Robots-Tag: noindex, nofollow`; `examprep.in.net` is the canonical domain.

## Dependencies

`next` 16.5.x, React 19.3, Prisma 5.19, Zod 4.6. `npm audit --omit=dev` is run in the release check;
anything critical/high is either upgraded or explicitly mitigated (for Next advisories without a 14.x
fix, the mitigations above are what make them unreachable).

## Deliberate trade-offs

- **No CSRF token** — Server Actions rely on Next's origin/host checks. The session cookie is
  `SameSite=lax`, so cross-site POSTs do not carry it.
- **No CSP** (see above).
- **No edge rate limiter** — the brakes are per-account/per-IP rows in Postgres. That survives
  serverless instances, but a distributed flood is better stopped in front of the app.
- **Sessions are not rotated** on privilege change; a new login creates a new row.
- **Role is a plain string**, not an enum.
- **No error tracker** — failures are visible in logs and in the daily `/api/health` probe, not in a
  dashboard.
