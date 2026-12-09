# Deploying to Vercel (second deployment: examprep.in.net)

The same repository runs in two places on purpose:

| Deployment | Domain | Where | Database |
|---|---|---|---|
| Primary | `chakrabortyenterprise.shop` | VPS, Docker Compose, nginx | Postgres in a container |
| Second | `examprep.in.net` | Vercel (Hobby) | **same Postgres, reached over TLS** |

Both read and write the same database, so a question imported once appears on both sites. The
content pipeline keeps publishing to the same place — nothing is duplicated.

> The VPS that hosts the primary deployment has a fixed expiry. Move the database to a managed
> Postgres (Neon / Supabase, both have a free tier) before that date; the steps are identical, only
> `DATABASE_URL` changes.

---

## 1. What Vercel cannot do (and what this repo does about it)

| Thing | On a VPS | On Vercel | Status |
|---|---|---|---|
| Next.js app, server actions, ISR | fine | fine | works as-is |
| Middleware auth check | cookie read | cookie read | works (no Prisma in middleware) |
| Image upload to `public/questions` | writable volume | read-only bundle | **returns 501** with a clear message (`src/app/api/admin/upload/route.ts`); add images to the repo instead, or wire object storage |
| Serving `/questions/*.svg` already in the repo | disk | bundled at build | works |
| Content generation (`pipeline/`) | runs for hours | 300 s function limit | stays on a VPS — it is not part of the Next app |
| Cron jobs | system cron | Hobby: **once a day max** | daily/weekly quiz builders stay where they are |
| SQLite | file on disk | no persistent disk | use `DATABASE_PROVIDER=postgresql` |

---

## 2. Database: make it reachable

The Vercel functions must open a TLS connection to Postgres.

**On the VPS (temporary, while it lives):**

1. Give Postgres a certificate (self-signed is enough for `sslmode=require`) and publish port 5432,
   or better: move to a managed Postgres now.

```bash
# inside the compose project on the VPS
docker compose -f docker-compose.prod.yml -f docker-compose.override.yml exec -T db \
  psql -U examprep -d examprep -c "ALTER SYSTEM SET ssl = on;"
direnv allow 2>/dev/null || true
```

**Managed Postgres (recommended, and required after the VPS expires):**

```bash
# 1. create the database (Neon dashboard → copy the pooled connection string)
# 2. load the dump taken from the VPS
gunzip -c db-YYYYMMDD.sql.gz | psql "postgresql://USER:PASS@HOST/DB?sslmode=require"
# 3. mark migrations as applied if the dump already has the schema
DATABASE_PROVIDER=postgresql DATABASE_URL="postgresql://…?sslmode=require" \
  node scripts/prisma.mjs migrate resolve --applied 0_init   # only if migrate deploy complains
```

Use the **pooled** connection string (Neon: host contains `-pooler`) with
`?sslmode=require&pgbouncer=true&connection_limit=1`. Serverless functions open and close
connections constantly; without the pooler you will exhaust `max_connections` within minutes.

---

## 3. Environment variables (Vercel → Project → Settings → Environment Variables)

| Name | Value | Notes |
|---|---|---|
| `DATABASE_URL` | pooled Postgres URL | `sslmode=require&pgbouncer=true&connection_limit=1` |
| `DATABASE_PROVIDER` | `postgresql` | makes `scripts/prisma.mjs` pick the PG schema |
| `NEXT_PUBLIC_SITE_URL` | `https://examprep.in.net` | drives canonical links, OG tags, sitemap and **every mail link** |
| `RESEND_API_KEY` | your Resend key | add `examprep.in.net` as a verified domain in Resend, otherwise mail from it is rejected |
| `MAIL_FROM` | `ExamPrep Bengal <no-reply@examprep.in.net>` | must match the verified Resend domain |
| `IMPORT_TOKEN` | same value as the VPS | lets the content pipeline publish to this deployment too |
| `REPORT_SALT` | same value as the VPS | keeps anonymous report hashes stable across both |
| `GIT_SHA` | `$VERCEL_GIT_COMMIT_SHA` | `/api/health` reports the deployed commit |

Do **not** set `UPLOADS_DISABLED` unless you also stop using the upload form.

---

## 4. Import the project

1. Vercel → **Add New → Project → Import Git Repository** → `debashis-1987/examprep-bengal`.
2. Framework preset: **Next.js** (auto-detected). Root directory: leave empty (the app is the repo root).
3. Build command: `npm run build` (already runs `prisma generate`), output: default.
4. Environment variables: the table above.
5. Deploy. First build takes ~3–5 minutes on the Hobby builder.

`/api/health` must answer `{"status":"ok","db":"up","sha":"<commit>"}`. If `db` is `down`, the
`DATABASE_URL` is wrong or the database is not reachable from the internet.

---

## 5. Domain

In Vercel → Project → **Domains → Add** `examprep.in.net`, then at the registrar:

- `examprep.in.net` → `A` record to `76.76.21.21`
- `www.examprep.in.net` → `CNAME` to `cname.vercel-dns.com`

TLS is issued automatically once DNS resolves. Resend needs its own DNS records on the same domain
(SPF, DKIM) — add those at the registrar too, or mail from `examprep.in.net` will fail.

---

## 6. Two live sites: what to expect

- **Sessions** are cookies scoped to the host. Logging in on one domain does not log you in on the
  other; both accept the same password because the users table is shared.
- **SEO**: each deployment declares itself canonical and lists itself in its own sitemap, so search
  engines see two copies of the same questions. Either accept that the newer domain takes over
  slowly, or `noindex` the old one when you are ready to retire it.
- **Content**: import once (VPS admin), it is in the shared database, both sites serve it after
  revalidation. The pipeline needs `IMPORT_TOKEN` only once because there is one database.
- **Uploads** made on the VPS land in its Docker volume, not in the Vercel bundle. On Vercel those
  URLs 404 until the file is committed to the repo. Today the site has one such image, so this is
  theoretical — keep it that way until object storage is wired.
