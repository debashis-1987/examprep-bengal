# ExamPrep Bengal

An exam-preparation portal for West Bengal civil-service, staff-selection and bank-exam aspirants. Students browse exam tracks, read study notes, take timed mock tests scored with negative marking, and track their progress. Admins manage the question bank, mock tests and notes.

A full-stack [Next.js 14](https://nextjs.org) application with server-rendered pages, Server Actions and a Prisma + SQLite database.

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

Next.js 14 (App Router) · React 18 · TypeScript · Prisma 5 + SQLite · Tailwind CSS · Zod · bcryptjs

## Getting started

```bash
npm install
cp .env.example .env      # Windows: copy .env.example .env
npx prisma migrate deploy # create/upgrade the SQLite schema (migrations)

# Existing database created with `prisma db push` (no migrations table)? Baseline it once:
#   npx prisma migrate resolve --applied 0_init
#   npx prisma migrate deploy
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
prisma/            schema, seed script, demo content
scripts/verify.ts  end-to-end verification suite
docs/              architecture, data model, actions, security, testing, deployment
src/
  app/
    (main)/        public + student pages (home, exams, notes, dashboard, bookmarks)
    (auth)/        login, signup
    (exam)/        test runner and result
    admin/         admin panel
    actions/       server actions (auth, tests, admin)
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
| `npm run db:push` | Dev only: sync schema without migrations (never on a database with data) |
| `npm run db:seed` | Seed demo content and users |
| `npm run db:reset` | Drop, recreate and reseed the database |

## Documentation

- [Architecture](./docs/architecture.md) — request flow, route groups, server/client boundary
- [Data model](./docs/data-model.md) — all 11 Prisma models and their relationships
- [Server actions](./docs/server-actions.md) — every mutation, its inputs and guards
- [Bulk import API](./docs/import-api.md) — token-authenticated question import and images
- [Security](./docs/security.md) — sessions, role guards, answer confidentiality, trade-offs
- [Testing](./docs/testing.md) — the verification suite and manual checklist
- [Deployment](./docs/deployment.md) — production build, SQLite limits, Docker, Postgres migration

## Notes

This is an independent practice platform, not affiliated with WBPSC, WBSSC or IBPS. Seeded questions are illustrative and meant to demonstrate the platform, not to reproduce real papers.
