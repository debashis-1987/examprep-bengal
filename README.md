# ExamPrep Bengal

An education portal for West Bengal civil-service, staff-selection and bank-exam aspirants. Students browse exam tracks, read study notes, take timed mock tests scored with negative marking, and track their progress. Admins manage the question bank, mock tests and notes.

## Exam tracks seeded

- **WBCS** — West Bengal Civil Service (WBPSC)
- **WBSSC** — Staff Selection, Group C & D
- **IBPS** — PO / Clerk & Banking

Each track ships with its own subjects, questions, sectional + full mock tests, and revision notes.

## Features

- **Accounts** — email/password auth with hashed passwords (bcrypt) and httpOnly cookie sessions.
- **Mock test engine** — countdown timer, question palette, mark-for-review, save-and-next, auto-submit on timeout, and answers persisted as you go.
- **Scoring** — marks per question with configurable negative marking; accuracy, per-section review and explanations after submission.
- **Bookmarks** — save tricky questions from a result page and revisit them later.
- **Dashboard** — attempts history, average and best score, correct/wrong breakdown.
- **Admin panel** — add questions, assemble mock tests from the bank, publish/delete tests, and publish markdown study notes. Role-guarded on both page and server-action level.
- **Study notes** — markdown content rendered with a small built-in renderer.

## Tech stack

Next.js 14 (App Router) · React 18 · TypeScript · Prisma + SQLite · Tailwind CSS · Zod · bcryptjs

## Getting started

```bash
npm install
cp .env.example .env      # or copy manually on Windows: copy .env.example .env
npx prisma db push        # create the SQLite schema
npm run db:seed           # load exams, questions, tests, notes and demo users
npm run dev               # http://localhost:3000
```

To reset and reseed at any time:

```bash
npm run db:reset
```

## Demo accounts

| Role    | Email                  | Password      |
| ------- | ---------------------- | ------------- |
| Student | student@examprep.in    | student1234   |
| Admin   | admin@examprep.in      | admin1234     |

## Project layout

```
prisma/
  schema.prisma         data model
  seed.ts               seeding script
  seed-data.ts          exam / question / note content
src/
  app/
    (main)/             public + student routes (home, exams, notes, dashboard, bookmarks)
    (auth)/             login, signup
    (exam)/             test runner and result
    admin/              admin panel
    actions/            server actions (auth, tests, admin)
  components/           UI, test runner, forms
  lib/                  prisma client, auth, scoring, queries, utils
  middleware.ts         route guard for authenticated areas
```

## Scripts

| Command           | Purpose                                  |
| ----------------- | ---------------------------------------- |
| `npm run dev`     | Start the dev server                     |
| `npm run build`   | Generate the Prisma client and build     |
| `npm run start`   | Run the production build                 |
| `npm run db:push` | Sync the Prisma schema to SQLite         |
| `npm run db:seed` | Seed demo content and users              |
| `npm run db:reset`| Drop, recreate and reseed the database   |

## Notes

This is an independent practice platform, not affiliated with WBPSC, WBSSC or IBPS. Content is illustrative and meant to demonstrate the platform.
