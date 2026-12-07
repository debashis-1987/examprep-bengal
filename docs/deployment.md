# Deployment

## Runtime requirements

| Requirement | Notes |
| --- | --- |
| Node.js | 18.17+ (Next.js 14 minimum) |
| Database | SQLite via Prisma — a single file, created by `prisma migrate deploy` (migrations, not `db push`) |
| Env vars | `DATABASE_URL` (see `.env.example`) |

## Local production build

```bash
npm install
cp .env.example .env
npx prisma migrate deploy   # applies 0_init -> 1_add_question_text -> 2_drop_question_text_columns
# Migrations must be applied with `prisma migrate deploy` (or `migrate dev` locally) and never by
# piping migration.sql into sqlite3 by hand: the table rebuild uses `PRAGMA foreign_keys=OFF`, which
# is a no-op inside a manual transaction, so child rows (QuestionText, TestQuestion, Answer) can be
# cascade-deleted. Prisma applies each migration outside a transaction for exactly this reason.
# If this database was created earlier with `prisma db push`, baseline it first:
#   npx prisma migrate resolve --applied 0_init && npx prisma migrate deploy
npm run db:seed          # optional: demo content
npm run build
npm run start            # serves on http://localhost:3000
```

`npm run build` runs `prisma generate` first, so the generated client always matches the schema.

## Environment variables

| Variable | Required | Example | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | `file:./dev.db` | Prisma connection string. For SQLite the path is relative to the `prisma/` directory. |

No other secrets are required; sessions are cookie-based. In production the session cookie is automatically marked `secure` (`process.env.NODE_ENV === "production"`), which means the app must be served over HTTPS.

## SQLite considerations

- The database is a **file** (`prisma/dev.db`). It is gitignored.
- **Single writer**: SQLite is fine for a single Node process. It does not support multiple app instances sharing state, so it is unsuitable for serverless/edge platforms that scale horizontally (Vercel functions, etc.) unless you switch to a networked database.
- **Persistence**: on any platform with an ephemeral filesystem, the SQLite file is lost on redeploy/restart. Mount a persistent volume, or migrate to Postgres.
- **Backups**: copy the `.db` file (SQLite is safe to copy while quiescent, or use `.backup`).

### Migrating to Postgres for production

1. Change the datasource in `prisma/schema.prisma`:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
2. Point `DATABASE_URL` at the Postgres instance.
3. Run `npx prisma migrate dev` locally, then `npx prisma migrate deploy` in CI/CD.
4. No application code changes are needed — all queries go through Prisma.

## Docker (single container)

A minimal example that keeps SQLite data on a volume:

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate && npm run build
ENV NODE_ENV=production
EXPOSE 3000
CMD ["sh", "-c", "npx prisma migrate deploy   # applies 0_init -> 1_add_question_text -> 2_drop_question_text_columns
# Migrations must be applied with `prisma migrate deploy` (or `migrate dev` locally) and never by
# piping migration.sql into sqlite3 by hand: the table rebuild uses `PRAGMA foreign_keys=OFF`, which
# is a no-op inside a manual transaction, so child rows (QuestionText, TestQuestion, Answer) can be
# cascade-deleted. Prisma applies each migration outside a transaction for exactly this reason.
# If this database was created earlier with `prisma db push`, baseline it first:
#   npx prisma migrate resolve --applied 0_init && npx prisma migrate deploy && npm run start"]
```

```bash
docker build -t examprep-bengal .
docker run -p 3000:3000 \
  -e DATABASE_URL="file:/data/prod.db" \
  -v examprep-data:/data \
  examprep-bengal
```

Seed the volume once with `docker exec -it <container> npx tsx prisma/seed.ts` if you want demo content.

## Platform notes

- **Vercel**: the app will build and deploy, but the SQLite file will not persist and cannot be shared across serverless instances. Use Postgres (Vercel Postgres, Neon, Supabase) before deploying there.
- **Railway / Render / Fly.io**: fine with a persistent volume and SQLite, or with Postgres.
- **Any VPS**: run behind a reverse proxy (nginx/Caddy) that terminates TLS, since the production cookie requires HTTPS.

## Production hardening checklist

Before exposing publicly, see [security.md](./security.md#deliberate-trade-offs-not-production-hardened). At minimum:

- Move to Postgres if you need more than one instance.
- Add login rate limiting.
- Consider unified login error messages to avoid user enumeration.
- Arrange backups for the database.
- Ensure HTTPS is terminated in front of the app.
- Rotate any credentials and review the seeded demo accounts (change or remove `admin1234`).
