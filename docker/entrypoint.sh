#!/bin/sh
# Container entrypoint: apply migrations, optionally seed, then exec the app.
#
# Migrations run before the server starts so a fresh database is always schema-
# complete. `migrate deploy` is idempotent (it applies only pending migrations),
# so it is safe on every boot and is the first step of the zero-downtime deploy
# described in docs/deployment.md.
#
# SEED_ON_BOOT=1 loads demo data (upsert-only) once the schema is ready. It is
# OFF by default and intended for local/CI only — never set it in production.
set -e

if [ -n "$DATABASE_URL" ]; then
  echo "[entrypoint] applying database migrations…"
  node scripts/prisma.mjs migrate deploy || {
    echo "[entrypoint] migration failed" >&2
    exit 1
  }

  if [ "${SEED_ON_BOOT:-0}" = "1" ]; then
    echo "[entrypoint] seeding demo data (SEED_ON_BOOT=1)…"
    SEED_FORCE=1 node_modules/.bin/tsx prisma/seed.ts || {
      echo "[entrypoint] seeding failed" >&2
      exit 1
    }
  fi
else
  echo "[entrypoint] DATABASE_URL not set — skipping migrations" >&2
fi

exec "$@"
