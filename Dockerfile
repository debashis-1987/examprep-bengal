# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# ExamPrep Bengal — production image
#
# Multi-stage, node:22-slim, runs as a non-root user. The build stage compiles
# the Next.js app; the runtime stage ships only the production server, the
# Prisma CLI (for `migrate deploy` at startup) and the seed/verify scripts.
#
#   docker build -t examprep-bengal .
#   docker build --build-arg GIT_SHA=$(git rev-parse --short HEAD) -t examprep-bengal .
# ---------------------------------------------------------------------------

ARG NODE_VERSION=22

# ----- deps: install all deps (incl. dev) for the build --------------------
FROM node:${NODE_VERSION}-slim AS deps
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci

# ----- builder: generate Prisma client + next build ------------------------
FROM node:${NODE_VERSION}-slim AS builder
WORKDIR /app
ARG GIT_SHA=unknown
ENV GIT_SHA=${GIT_SHA}
ENV NEXT_TELEMETRY_DISABLED=1
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# `next build` never touches the database (all DB pages are dynamic), so this
# succeeds without a running Postgres. DATABASE_PROVIDER=postgresql selects the
# Postgres schema so the generated client matches the production datasource.
ENV DATABASE_PROVIDER=postgresql
RUN npx prisma generate --schema prisma/postgres/schema.prisma \
    && npm run build

# ----- runner: minimal runtime, non-root -----------------------------------
FROM node:${NODE_VERSION}-slim AS runner
WORKDIR /app
ARG GIT_SHA=unknown
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    GIT_SHA=${GIT_SHA} \
    DATABASE_PROVIDER=postgresql

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates curl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system --gid 1001 nodejs \
    && useradd --system --uid 1001 --gid nodejs nextjs

# Production deps + Prisma CLI and tsx so `migrate deploy`, `db:seed` and the
# verify script can run inside the container when needed.
COPY package.json package-lock.json ./
# `npm ci --omit=dev` drops devDependencies, and the later `npm install --no-save tsx` was silently
# a no-op in this image, so `npm run db:seed` and `scripts/build-daily.ts` died with "tsx: not found"
# on the server while the same commands worked locally. Copy the runners from the builder stage and
# fail the image build if they are not runnable.
RUN npm ci --omit=dev && npm install --no-save --include=dev prisma@5.19.1 tsx@4.16.2 \
    && node_modules/.bin/tsx --version \
    && npm cache clean --force

COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.mjs ./next.config.mjs
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/src ./src
COPY --from=builder /app/tsconfig.json ./tsconfig.json
# The generated client (built against the Postgres schema).
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma/client ./node_modules/@prisma/client

# Writable runtime dirs for uploaded question images and the entrypoint.
RUN mkdir -p /app/public/questions && chown -R nextjs:nodejs /app

COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
  CMD curl -fsS http://127.0.0.1:3000/api/health || exit 1

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["node_modules/.bin/next", "start", "-p", "3000"]
