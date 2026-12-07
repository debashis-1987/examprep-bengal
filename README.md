# ExamPrep Bengal

An exam-preparation portal for West Bengal civil-service, staff-selection and bank-exam aspirants. Students browse exam tracks, read study notes, take timed mock tests scored with negative marking, and track their progress. Admins manage the question bank, mock tests and notes.

A full-stack [Next.js 14](https://nextjs.org) application with server-rendered pages, Server Actions and a Prisma database — SQLite for local development, PostgreSQL 16 in production.

## Exam tracks

| Track | Category | Coverage |
| --- | --- | --- |
| **WBCS** — West Bengal Civil Service | PSC | GS, Polity, Aptitude, Reasoning, English |
| **WBSSC** — Staff Selection, Group C & D | SSC | GK, Mathematics, Reasoning, English |
| **IBPS** — PO / Clerk & Banking | Banking | Quant, Reasoning, English, GA, Computer |

Each track ships with its own subjects, question bank, sectional + full mock tests, and revision notes.

## Features

- **Accounts** — email/password auth, bcrypt-hashed passwords, server-side sessions in httpOnly cookies. Generic login errors, constant-time compare and per-email+IP throttling.
- **Mock test engine** — countdown timer, question palette, mark-for-review, save-and-next, auto-submit on timeout; answers persist as you go and in-progress tests resume. Saves retry on failure and are flushed before submit; the deadline is enforced server-side.
- **Scoring** — per-question marks with configurable negative marking, accuracy, and full per-question review with explanations after submission. Submits are transactional and idempotent.
- **Dashboard** — attempt history, average and best score, correct/wrong breakdown.
- **Bookmarks** — save tricky questions and revisit them later.
- **Admin panel** — searchable/filterable, paginated question bank; edit with a student preview; soft-delete that preserves past results; test and note management. Guarded at page and action level.
- **Study notes** — markdown content rendered by a dependency-free renderer (headings, links, tables, images, blockquotes, rules, lists).

## Tech stack

Next.js 14 (App Router) · React 18 · TypeScript · Prisma 5 · PostgreSQL 16 (prod) / SQLite (dev) · Tailwind CSS · Zod · bcryptjs

## Getting started

Local development uses SQLite (zero setup):

```bash
npm install
cp .env.example .env      # Windows: copy .env.example .env  (DATABASE_PROVIDER=sqlite)
npx prisma migrate deploy # apply every migration from an empty database

npm run db:seed           # generate the Prisma client, then load demo data (upsert-only)
npm run dev               # http://localhost:3000
```

`db:seed` runs `prisma generate` first, so it is safe on a fresh checkout. Seeding is
idempotent and never deletes users, attempts or answers; it refuses to run when
`NODE_ENV=production` unless you set `SEED_FORCE=1`.

Reset and reseed at any time:

```bash
npm run db:reset
```

### Using PostgreSQL locally

Prisma cannot switch `provider` from an env var, so the repo ships two schemas
selected by `DATABASE_PROVIDER` (default `sqlite`): `sqlite` → `prisma/`,
`postgresql` → `prisma/postgres/`. The `db:*` scripts route through
`scripts/prisma.mjs` accordingly.

```bash
docker compose up -d db                    # postgres:16 on localhost:5432
export DATABASE_PROVIDER=postgresql
export DATABASE_URL="postgresql://examprep:examprep@localhost:5432/examprep?schema=public"
npm run db:migrate && npm run db:seed && npm run dev
```

### Docker (production stack)

```bash
cp .env.production.example .env            # fill in secrets
GIT_SHA=$(git rev-parse --short HEAD) \
  docker compose -f docker-compose.prod.yml up -d --build
```

Multi-stage `Dockerfile` (node:22-slim, non-root), Postgres + volumes, health
endpoint at `GET /api/health`, and a zero-downtime migrate → build → restart
flow. See [docs/deployment.md](./docs/deployment.md).

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Student | `student@examprep.in` | `student1234` |
| Admin | `admin@examprep.in` | `admin1234` |

> Change or remove these before any real deployment.

## Verify it works

With the app running and the database seeded:

```bash
npx tsx scripts/verify.ts
```

This runs an end-to-end suite over HTTP (public routes, 404s, auth/role protection, answer confidentiality, cross-user isolation, scoring, bookmarks, sessions, data integrity) and prints `N passed, 0 failed`. See [docs/testing.md](./docs/testing.md).

## Project layout

```
prisma/
  schema.prisma           SQLite schema (dev default)
  migrations/             SQLite migrations
  postgres/
    schema.prisma         PostgreSQL schema (prod)
    migrations/           PostgreSQL migrations
scripts/verify.ts         end-to-end verification suite
scripts/prisma.mjs        DATABASE_PROVIDER-aware Prisma CLI wrapper
docs/                     architecture, data model, actions, security, testing, deployment
src/
  app/
    (main)/        public + student pages (home, exams, notes, dashboard, bookmarks)
    (auth)/        login, signup
    (exam)/        test runner and result
    admin/         admin panel
    actions/       server actions (auth, tests, admin)
    api/health/    health probe (db + build sha)
  components/      UI, test runner, forms
  lib/             prisma client, auth, scoring, queries, utils
  middleware.ts    cookie-presence guard for protected routes
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Generate the Prisma client and build for production |
| `npm run start` | Run the production build |
| `npm run db:generate` | Generate the Prisma client for the active provider |
| `npm run db:migrate` | Apply all migrations (`migrate deploy`) for the active provider |
| `npm run db:migrate:dev` | Create + apply a migration locally (`migrate dev`) |
| `npm run db:push` | Dev only: sync schema without migrations (never on a database with data) |
| `npm run db:seed` | Seed demo content and users |
| `npm run db:reset` | Drop, recreate and reseed the database |
| `npm run verify` | Run the end-to-end verification suite against a running server |

## Production

- `Dockerfile` — multi-stage, `node:22-slim`, non-root user.
- `docker-compose.yml` — local full stack (app + Postgres 16).
- `docker-compose.prod.yml` — production stack (app + Postgres 16 + volumes).
- `GET /api/health` — database connectivity + build SHA (used by healthchecks).
- CI (`.github/workflows/ci.yml`) — install → `prisma generate` → `migrate deploy`
  → seed → build → start → `scripts/verify.ts`, plus an empty-database build guard.

## Documentation

- [Architecture](./docs/architecture.md) — request flow, route groups, server/client boundary
- [Data model](./docs/data-model.md) — all 11 Prisma models and their relationships
- [Server actions](./docs/server-actions.md) — every mutation, its inputs and guards
- [Bulk import API](./docs/import-api.md) — token-authenticated question import and images
- [Security](./docs/security.md) — sessions, role guards, answer confidentiality, trade-offs
- [Testing](./docs/testing.md) — the verification suite and manual checklist
- [Deployment](./docs/deployment.md) — SQLite/Postgres paths, migrations, Docker, health, zero-downtime deploy

## Notes

This is an independent practice platform, not affiliated with WBPSC, WBSSC or IBPS. Seeded questions are illustrative and meant to demonstrate the platform, not to reproduce real papers.
