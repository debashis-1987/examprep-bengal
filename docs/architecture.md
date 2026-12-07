# Architecture

ExamPrep Bengal is a server-rendered Next.js 14 application using the App Router. All reads go through React Server Components, and all writes go through Server Actions. There is no separate API layer — the database is queried directly from server code via Prisma.

## High-level flow

```
Browser
  │
  ├─ GET /exams/ibps-po ──────► Server Component (page.tsx)
  │                                 │
  │                                 └─ src/lib/queries.ts ──► Prisma ──► SQLite
  │                                 ◄── streamed HTML + RSC payload
  │
  └─ POST (form submit) ──────► Server Action (src/app/actions/*)
                                    │
                                    ├─ auth/role check
                                    ├─ zod validation
                                    ├─ Prisma write
                                    └─ redirect() / revalidatePath()
```

Static/public pages are rendered per request (`ƒ` in the build output) because they read live data. Only `/_not-found` is fully static.

## Request pipeline

1. **Middleware** (`src/middleware.ts`) runs first. For the protected prefixes it checks only whether an `ep_session` cookie exists. If absent, it redirects to `/login?next=<path>`. It does not validate the session or the role — that is deliberate, because middleware runs on the Edge runtime without Prisma access.
2. **Layout** resolves the current user with `getCurrentUser()` and renders the header/footer with the correct auth state.
3. **Page** (Server Component) calls a query from `src/lib/queries.ts`, or a guarded helper (`requireUser`, `requireAdminPage`).
4. **Server Action** (on form submit) re-checks auth and role, validates input with Zod, performs the write, then `redirect()` or `revalidatePath()`.

## Route groups

The App Router uses route groups (parenthesised folders) so different sections can have different chrome without affecting the URL.

| Folder | URL | Layout | Purpose |
| --- | --- | --- | --- |
| `src/app/(main)/` | `/`, `/exams`, `/notes`, `/dashboard`, `/bookmarks` | Marketing header + footer | Public and student pages |
| `src/app/(auth)/` | `/login`, `/signup` | Minimal centred layout | Authentication |
| `src/app/(exam)/` | `/attempts/[id]`, `/attempts/[id]/result` | Bare full-height layout | Distraction-free test runner |
| `src/app/admin/` | `/admin/*` | Admin chrome with side nav | Content management |

`src/app/layout.tsx` is the root layout (fonts, global CSS, metadata). `src/app/not-found.tsx`, `error.tsx`, and `loading.tsx` provide the global boundaries.

## Directory map

```
src/
  app/
    layout.tsx                  root layout, metadata
    globals.css                 Tailwind layers + component classes
    error.tsx / loading.tsx     global boundaries
    not-found.tsx               global 404
    (main)/
      layout.tsx                public/student chrome
      page.tsx                  landing page
      exams/page.tsx            exam catalogue
      exams/[slug]/page.tsx     exam detail (tests + notes)
      notes/page.tsx            notes index
      notes/[slug]/page.tsx     note reader
      dashboard/page.tsx        student analytics
      bookmarks/page.tsx        saved questions
    (auth)/
      layout.tsx                centred auth chrome
      login/page.tsx
      signup/page.tsx
    (exam)/
      layout.tsx                full-height runner chrome
      attempts/[id]/page.tsx    test runner (server → client)
      attempts/[id]/result/page.tsx  result + answer review
    admin/
      layout.tsx                admin guard + nav
      page.tsx                  overview stats
      questions/page.tsx        question bank CRUD
      tests/page.tsx            mock test builder
      notes/page.tsx            study note publisher
    actions/
      auth.ts                   signup, login, logout
      tests.ts                  start, save answer, submit, bookmark
      admin.ts                  question/test/note CRUD
  components/
    ui.tsx                      Badge, Stat, ProgressBar, EmptyState, SectionHeading
    site-header.tsx / site-footer.tsx / mobile-menu.tsx
    logo.tsx
    test-runner.tsx             the client-side exam engine
    markdown.tsx                minimal markdown renderer
    bookmark-button.tsx
    login-form.tsx / signup-form.tsx
    start-test-button.tsx
    admin/question-form.tsx / test-form.tsx / note-form.tsx
  lib/
    prisma.ts                   singleton Prisma client
    auth.ts                     sessions + guards
    scoring.ts                  pure scoring function
    queries.ts                  read helpers
    utils.ts                    formatting helpers
  middleware.ts                 cookie-presence guard
```

## Client vs server boundary

Only these components ship JavaScript to the browser:

- `test-runner.tsx` — needs timers, local answer state, and the palette.
- `*-form.tsx` (auth, admin) — need `useFormState` and interactive resets.
- `bookmark-button.tsx`, `start-test-button.tsx`, `mobile-menu.tsx` — interactive widgets.

Everything else is a Server Component. The test runner receives only the question body and the four option texts; it never receives `correctOption` or `explanation`. See [security.md](./security.md#answer-confidentiality).

## Rendering and caching

- Pages are dynamic (`ƒ`) because they depend on cookies and live database state.
- Admin writes call `revalidatePath()` so the affected list re-renders on the next request.
- `redirect()` is used inside Server Actions and guarded pages for control flow.

## Error handling

- Server Actions that can fail on user input return a typed state object (`{ error }` / `{ success }`) rather than throwing, so forms can render messages.
- Guards throw `UNAUTHORIZED` / `FORBIDDEN` for programmatic callers and `redirect()` for page-level guards.
- `error.tsx` provides a client-side reset boundary; `not-found.tsx` handles missing slugs.
