# Testing

## Automated verification suite

`scripts/verify.ts` is a self-contained end-to-end suite that exercises the running application over HTTP against the seeded database.

### Run it

```bash
# 1. Create the schema and seed the database
npx prisma migrate deploy
npm run db:seed

# 2. Start the app (production build recommended)
npm run build
npm run start            # or: npm run dev

# 3. In another terminal, run the suite
npx tsx scripts/verify.ts
```

Override the target with `VERIFY_BASE_URL` if not on port 3000:

```bash
VERIFY_BASE_URL=http://localhost:4000 npx tsx scripts/verify.ts
```

The suite creates temporary sessions and an attempt, then deletes them at the end, so it can be run repeatedly without polluting data.

### What it covers

| Group | Checks |
| --- | --- |
| A. Public routes | Home, exams, notes, login, signup and every seeded exam/note slug return 200 |
| B. 404 handling | Unknown exam and note slugs render the not-found page |
| C. Anonymous protection | Dashboard, bookmarks, all admin pages and attempts redirect anonymous users |
| D. Authenticated pages | Student pages and all admin pages load for the right role |
| E. Admin isolation | A student request to any `/admin/*` page contains no admin content |
| F. Answer confidentiality | The runner HTML contains no explanation substrings and no `correctOption` |
| G. Cross-user isolation | Another user's attempt returns no question data and no runner UI |
| H. Scoring | Mixed correct/wrong scoring matches the pure function exactly; result page renders |
| I. Submit lifecycle | A submitted attempt cannot re-open the runner |
| J. Bookmarks | Bookmarks appear on the page; duplicates are rejected by the unique constraint |
| K. Sessions | Expired and invalid session tokens are rejected |
| L. Data integrity | Every question/test/exam has valid, non-empty content |
| M. Topics/stages | Railway exams, stage sections, pattern numbers |
| N. Admin edit | Admin can open the edit page; students cannot |
| O. Bulk import | Token auth, idempotent insert, all-or-nothing validation |
| P. Images | Runner renders a question image |
| Q. Server time enforcement | An answer saved after the deadline is rejected (`TIME_UP`), no row written; grace window boundary |
| R. Foreign questionId | An answer for a question not in the test is rejected (`INVALID_QUESTION`) |
| S. Double submit | A second submit is a no-op and does not double-score |
| T. Login hygiene | Unknown email and wrong password yield byte-identical text; throttling after 5 failures |
| U. Daily quiz | Builder creates one quiz per exam, second run returns existing (idempotent), 10 questions, 8 min, 0 negative, pick log written |
| V. Weekly mock | Section counts equal `ExamStage.sectionsJson`, duration + negative marking match the stage, second run is a no-op |
| W. SEO routes | `/today`, `/current-affairs`, `/mocks`, `/sitemap.xml`, `/robots.txt`, `/current-affairs/rss.xml` return 200; digest renders headlines + linked quiz |
| X. Streak | First daily submit increments to 1, a second same-day submit does not, ordinary mocks do not count |

Expected output ends with `===== N passed, 0 failed =====`.

### Notes on assertions

- Next.js delivers `redirect()` from a page during streaming as an in-payload redirect (`NEXT_REDIRECT` + `<meta http-equiv="redirect">`) with HTTP 200, not always a 3xx. Assertions accept either form.
- `notFound()` also streams with a 200 status; assertions check for the not-found content rather than the status code.

## Manual browser checklist

The suite is HTTP-level. These flows were additionally verified in a real browser:

- Sign up with a new email → lands on dashboard, session set.
- Duplicate email → inline error "An account with this email already exists."
- Log in / log out → correct redirects; header reflects auth state.
- Wrong password and unknown email both show "Invalid email or password." — identical text.
- Start a mock → select options → mark for review → submit → result with score and per-question review.
- **Kill the network mid-test** → each answer shows "Not saved — retrying", the save retries with backoff, and the selection survives; restoring the network saves it. Submitting with a pending save flushes it first.
- Let the timer run out → the banner reads "Time up — answers after the deadline were not accepted." and options lock.
- Bookmark a question on the result page → appears under *Bookmarks*.
- Re-open a submitted attempt URL → redirected to its result.
- Admin question bank: search by stem, filter by exam/subject/topic/status/difficulty, page through results (50/page); Edit shows a Preview panel; Delete asks for confirmation and deactivates (soft-deletes) a used question.
- Admin: add a question, build a test from the bank, publish a note → all appear immediately.
- Mobile viewport (390 px): header collapses to a working menu; cards stack.

## Type and build checks

```bash
npx tsc --noEmit        # type check
npm run build           # production build (also runs prisma generate)
```

Both must pass cleanly before shipping.

## Scoring unit checks

`scoreAttempt` is pure and dependency-free. Quick mental/unit expectations:

- All correct, 4 questions × 2 marks → 8.
- All wrong, 4 questions, −0.25 → −1.
- 1 correct, 1 wrong, 2 skipped at 1 mark / −0.25 → 0.75, accuracy 50%.

These are asserted inside the suite (group H) using real seeded questions.

## Known gaps

- No concurrency test (two tabs submitting the same attempt simultaneously).
- No load/performance testing.
- No accessibility automation; the UI was checked visually only.
