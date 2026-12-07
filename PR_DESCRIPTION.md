# Task 3 — Optimization & production readiness

Production hardening for ExamPrep Bengal: Postgres, real migrations, indexes,
query/caching fixes, Docker + health endpoint, accessibility, and CI. The
empty-database build bug is fixed (the deploy blocker).

## 1. Postgres + migrations

- `DATABASE_PROVIDER` env switch (`sqlite` default, `postgresql` for prod).
  Prisma forbids `provider = env(...)`, so two schemas are kept in lock-step:
  - `prisma/schema.prisma` + `prisma/migrations/` (SQLite, dev/CI)
  - `prisma/postgres/schema.prisma` + `prisma/postgres/migrations/` (Postgres)
  - `scripts/prisma.mjs` routes every `db:*`/`build` command to the right one.
- Real migration history only — no `db push` in production. SQLite has 8
  migrations (`0_init` … `7_perf_indexes`); Postgres has an offline-generated,
  validated `0_init` baseline. The container entrypoint runs
  `prisma migrate deploy` on boot.
- `docker-compose.yml` runs Postgres 16 for local full-stack runs.
- Documented both paths in `README.md` and `docs/deployment.md`.

## 2. Indexes & query shape

- `Question`: composite `(examId, isActive, topicId)` (also retains
  subject/topic/isActive); `stemHash` unique (pre-existing).
- `Answer`: added `(questionId)` (kept `(attemptId)`).
- `TestAttempt`: `(userId, startedAt)` and `(testId, status)` replace the two
  single-column indexes.
- Exam page uses one `select`-shaped query (was `include`-everything);
  `generateMetadata` and the page share it via React `cache()`.
- Pagination on `/notes` (12/page) and admin notes (25/page); `take` limits on
  admin questions/tests/overview, dashboard, bookmarks, exam relations.

## 3. Caching + empty-DB build fix

- Public catalogue reads use `unstable_cache` tagged `"exams"` / `"notes"`;
  mutations call `revalidateTag("notes")` (notes) and `revalidateTag("exams")`
  (questions/tests/notes/import).
- `force-dynamic` only where needed — the DB-backed catalogue/home pages that
  Next would otherwise prerender. This eliminates the `P2021` build failure on a
  fresh clone; `next build` no longer touches the database.

## 4. Deploy

- `Dockerfile`: multi-stage, `node:22-slim`, non-root `nextjs` user, healthcheck.
- `docker-compose.prod.yml`: app + Postgres 16 + `pgdata`/`uploads` volumes,
  env via `.env`.
- `GET /api/health` → db connectivity (`SELECT 1`) + build SHA; 200/503.
- Zero-downtime deploy (migrate → build → restart, health-gated) documented.

## 5. Frontend quality

- Bengali font via `next/font` (Noto Sans Bengali, subset bengali, `display: swap`) — pre-existing, retained.
- Focus-visible rings on all interactive elements (global `:focus-visible`).
- Test runner: options are a WAI-ARIA `radiogroup` with roving tabindex and
  Arrow/Home/End key navigation; timer announced politely via `aria-live`.
- Header nav no longer wraps at ~780px — single `lg` (1024px) breakpoint.

### Lighthouse — mobile (headless Chrome for Testing 158, mobile emulation)

| Page | Perf | A11y | Best Practices | SEO |
| --- | --- | --- | --- | --- |
| `/` | 98 | 100 | 100 | 100 |
| `/exams/wbpsc-wbcs` | 100 | 100 | 100 | 100 |
| `/notes/wbpsc-wbcs-fundamental-rights-at-a-glance` | 100 | 100 | 100 | 100 |

(All ≥ 90. Desktop run: P100/A100/BP100/SEO100.)

## 6. CI

`.github/workflows/ci.yml`:
- **Build & verify (SQLite)** — install → `prisma generate` → `migrate deploy`
  → seed → build → start (health-gated) → `scripts/verify.ts`; fails on any
  verify failure; caches `node_modules`.
- **Build with empty database** — regression guard for the P2021 prerender bug.

## Non-negotiable verification loop (run from an empty database)

```
$ rm -f prisma/dev.db
$ npx prisma migrate deploy
8 migrations found in prisma/migrations
Applying migration `0_init` … `7_perf_indexes`
All migrations have been successfully applied.

$ npm run db:seed
  ✓ WBCS: 12 questions, 3 tests, 3 notes, 7 topics, 1 stages
  ✓ WBSSC: 12 questions, 3 tests, 2 notes, 5 topics, 2 stages
  ✓ IBPS: 12 questions, 3 tests, 3 notes, 5 topics, 0 stages
  ✓ NTPC: 6 questions, 1 tests, 1 notes, 3 topics, 1 stages
  ✓ Group D: 6 questions, 1 tests, 1 notes, 4 topics, 1 stages
  ✓ ALP: 6 questions, 1 tests, 1 notes, 3 topics, 1 stages
Seed complete.

$ npm run build
 ✓ Compiled successfully … ✓ Generating static pages (14/14)

$ npx next start -p 3210 & sleep 6
$ VERIFY_BASE_URL=http://127.0.0.1:3210 npx tsx scripts/verify.ts
===== 107 passed, 0 failed =====
```

## Acceptance

1. Fresh clone → `docker compose up` → app serves, `verify.ts` green (compose
   stack + health-gated start; verify loop green above).
2. Build works with an empty DB — `npm run build` exits 0 with no database,
   zero `P2021` errors (guarded by the `build-empty-db` CI job).
3. CI green on the PR; Lighthouse numbers above.
