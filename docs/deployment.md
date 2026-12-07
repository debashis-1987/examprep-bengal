# Deployment

## Runtime requirements

| Requirement | Notes |
| --- | --- |
| Node.js | 22 (the Docker image uses `node:22-slim`) |
| Database | **PostgreSQL 16** in production; SQLite for local dev (see below) |
| Env vars | `DATABASE_URL`, `DATABASE_PROVIDER`, and optionally `IMPORT_TOKEN`, `GIT_SHA` |

## Two database paths

Prisma cannot set `provider` from an environment variable, so the repo keeps
two schemas that differ only in the datasource provider. `DATABASE_PROVIDER`
selects which one (and therefore which migrations folder) every Prisma command
uses, via `scripts/prisma.mjs`:

| `DATABASE_PROVIDER` | Schema | Migrations |
| --- | --- | --- |
| `sqlite` (default) | `prisma/schema.prisma` | `prisma/migrations` |
| `postgresql` | `prisma/postgres/schema.prisma` | `prisma/postgres/migrations` |

The `npm run db:*` and `build` scripts all route through the wrapper, and the
plain `npx prisma …` commands keep working for SQLite (the default schema).

### Local development (SQLite — zero setup)

```bash
npm install
cp .env.example .env          # DATABASE_PROVIDER=sqlite, DATABASE_URL="file:./dev.db"
npx prisma migrate deploy     # applies every migration from an empty DB
npm run db:seed               # demo content (upsert-only)
npm run dev                   # http://localhost:3000
```

This is the path used by the verification loop and CI. `dev.db` is gitignored.

### Production / staging (PostgreSQL)

```bash
export DATABASE_PROVIDER=postgresql
export DATABASE_URL="postgresql://user:pass@host:5432/examprep?schema=public"
npm run db:migrate            # node scripts/prisma.mjs migrate deploy → Postgres migrations
npm run db:seed               # optional demo content
npm run build && npm start
```

For local Postgres without a real server, use the provided compose file:

```bash
docker compose up -d db       # postgres:16 on localhost:5432 (user/pass/db: examprep)
DATABASE_PROVIDER=postgresql \
DATABASE_URL="postgresql://examprep:examprep@localhost:5432/examprep?schema=public" \
npm run db:migrate && npm run db:seed
```

## Migrations (never `db push` in production)

Every schema change ships as a migration under the matching folder and is
applied with `prisma migrate deploy`:

- SQLite: `prisma/migrations/` (`0_init` … `7_perf_indexes`)
- Postgres: `prisma/postgres/migrations/` (single `0_init` baseline)

`db push` remains for quick local experiments only. The production entrypoint
runs `migrate deploy` on every boot (idempotent), so a fresh database is always
schema-complete. To create a new migration locally:

```bash
npm run db:migrate:dev -- --name add_something
```

## Environment variables

| Variable | Required | Example | Purpose |
| --- | --- | --- | --- |
| `DATABASE_PROVIDER` | Yes | `sqlite` / `postgresql` | Selects schema + migrations |
| `DATABASE_URL` | Yes | `postgresql://…` / `file:./dev.db` | Prisma connection string |
| `IMPORT_TOKEN` | No | long random string | Enables `POST /api/admin/import`; unset disables it |
| `IMPORT_TOKEN_LABEL` | No | `production` | Label recorded on import batches |
| `GIT_SHA` | No | `abc1234` | Surfaced by `GET /api/health` |

In production the session cookie is automatically `secure`, so the app must be
served over HTTPS.

## Health endpoint

```
GET /api/health
200 { "status":"ok", "db":"up", "sha":"abc1234", "uptimeSec":42, "latencyMs":3 }
503 { "status":"degraded", "db":"down", "sha":"abc1234", "error":"…" }
```

It runs `SELECT 1` against the database and reports the build SHA. Both Docker
compose files use it as a `HEALTHCHECK`, and the deploy script polls it before
sending traffic to a new container.

## Docker

### Production stack (app + Postgres + volumes)

```bash
cp .env.production.example .env     # fill in POSTGRES_* and IMPORT_TOKEN
GIT_SHA=$(git rev-parse --short HEAD) \
  docker compose -f docker-compose.prod.yml up -d --build
```

Services: `app` (multi-stage image, non-root `nextjs` user, `node:22-slim`),
`db` (`postgres:16-alpine`), named volumes `pgdata` and `uploads` (uploaded
question images). Migrations run in the app entrypoint before the server starts.

### Local full-stack

```bash
docker compose up --build            # app on :3000 + Postgres on :5432
```

### Building the image directly

```bash
docker build --build-arg GIT_SHA=$(git rev-parse --short HEAD) -t examprep-bengal .
docker run -p 3000:3000 \
  -e DATABASE_URL="postgresql://user:pass@host:5432/examprep?schema=public" \
  examprep-bengal
```

`next build` runs with no database available — every DB-backed page is
rendered dynamically (see "Build with an empty database" below).

## Zero-downtime deploy

The image is designed so a deploy never serves traffic against a
half-migrated database or an unhealthy container.

1. **Build** the new image *before* touching the running one:
   ```bash
   GIT_SHA=$(git rev-parse --short HEAD) \
     docker compose -f docker-compose.prod.yml build app
   ```
2. **Migrate** — the new container's entrypoint runs `prisma migrate deploy`
   (forward-only, idempotent) on boot. Migrations must be backward compatible
   with the *previous* release so old and new containers can coexist briefly
   during the swap (expand/contract: add columns first, drop later).
3. **Restart** with the health-gated swap, so a bad release is rejected before
   it takes traffic:
   ```bash
   GIT_SHA=$(git rev-parse --short HEAD) \
     docker compose -f docker-compose.prod.yml up -d --no-deps app
   # block until the new container passes its healthcheck
   until curl -fsS http://127.0.0.1:3000/api/health | grep -q '"status":"ok"'; do sleep 2; done
   ```
   With a reverse proxy (nginx/Caddy/Traefik) in front, run two app replicas
   and roll them one at a time (`docker compose up -d --scale app=2 --no-recreate`
   then recreate each), failing the rollout if `/api/health` never turns 200.

## Build with an empty database

Historically the build failed on a fresh clone with `P2021` while prerendering
`/exams` and `/notes`. All database-backed pages now render dynamically
(`export const dynamic = "force-dynamic"` on the catalogue/home pages that
Next would otherwise prerender), and catalogue reads are cached at the data
layer. `next build` therefore touches no database — enforced by the
`build-empty-db` job in CI.

## Platform notes

- **Any VPS / Railway / Render / Fly.io**: use `docker-compose.prod.yml` with a
  managed or container Postgres and terminate TLS at a reverse proxy.
- **Vercel**: works with Postgres (Neon/Supabase); set `DATABASE_PROVIDER=postgresql`
  and run migrations from CI, not at request time.
- **Backups**: `pg_dump` the Postgres database on a schedule; test restores.

## Production hardening checklist

See [security.md](./security.md#deliberate-trade-offs-not-production-hardened).
At minimum: change the seeded demo accounts, set a strong `IMPORT_TOKEN`, run
behind HTTPS, arrange database backups, and keep `NODE_ENV=production` so the
seed script refuses to run unless `SEED_FORCE=1`.
