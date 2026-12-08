#!/usr/bin/env bash
#
# Deploy the production stack on the app host.
#
#   ./scripts/deploy.sh
#
# Idempotent: re-running on an unchanged HEAD rebuilds the same image, recreates
# the container and prints the same SHA. Safe to interrupt — the running
# container is only replaced at the `up -d` step, after the build succeeds.
#
# What it does (and nothing else):
#   1. git pull
#   2. write the short SHA into GIT_SHA in .env (baked into the image + /api/health)
#   3. docker compose build
#   4. docker compose up -d
#   5. poll /api/health until it answers ok+db up for this SHA, or time out
#
# It does NOT run the seed, does NOT touch cron or nginx, and never prints the
# contents of .env.
#
# Optional environment overrides:
#   APP_DIR          clone location            (default: /opt/examprep)
#   HEALTH_URL       probe target              (default: http://127.0.0.1:${APP_PORT}/api/health)
#   HEALTH_TIMEOUT   seconds to wait for ok    (default: 180)
#   HEALTH_INTERVAL  seconds between probes    (default: 3)

set -euo pipefail

APP_DIR="${APP_DIR:-/opt/examprep}"
HEALTH_TIMEOUT="${HEALTH_TIMEOUT:-180}"
HEALTH_INTERVAL="${HEALTH_INTERVAL:-3}"

COMPOSE_PROD="$APP_DIR/docker-compose.prod.yml"
COMPOSE_OVERRIDE="$APP_DIR/docker-compose.override.yml"
ENV_FILE="$APP_DIR/.env"

log()  { printf '[deploy] %s\n' "$*"; }
warn() { printf '[deploy] WARNING: %s\n' "$*" >&2; }
die()  { printf '[deploy] ERROR: %s\n' "$*" >&2; exit 1; }

# --- preflight ------------------------------------------------------------

[ -d "$APP_DIR" ]           || die "app directory not found: $APP_DIR"
[ -f "$ENV_FILE" ]          || die "missing $ENV_FILE — refusing to deploy without production secrets (mode 600, never commit it)"
[ -f "$COMPOSE_PROD" ]      || die "missing $COMPOSE_PROD"

# The override file remaps the published port to 127.0.0.1:3100 because host
# port 3000 has a stale kernel binding. Deploying without it re-publishes on
# :3000 and takes the site down, so it is required.
[ -f "$COMPOSE_OVERRIDE" ]  || die "missing $COMPOSE_OVERRIDE (server-only port remap 127.0.0.1:3100:3000); deploying without it breaks the site"

for bin in git docker curl grep sed; do
  command -v "$bin" >/dev/null 2>&1 || die "required command not found: $bin"
done

cd "$APP_DIR"

# Both files, this order, every time.
compose() {
  docker compose -f "$COMPOSE_PROD" -f "$COMPOSE_OVERRIDE" "$@"
}

log "app dir: $APP_DIR"

# --- 1. update the checkout ----------------------------------------------

PREV_SHA="$(git rev-parse --short HEAD 2>/dev/null || echo unknown)"
log "current HEAD: $PREV_SHA"

log "git pull"
git pull --ff-only

SHA="$(git rev-parse --short HEAD)"
log "target SHA: $SHA"

# --- 2. record the SHA in .env -------------------------------------------
# Read APP_PORT for the health probe before anything is rewritten.

APP_PORT="$(sed -n 's/^APP_PORT=//p' "$ENV_FILE" | tail -n1)"
APP_PORT="${APP_PORT:-3100}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:${APP_PORT}/api/health}"

if grep -q '^GIT_SHA=' "$ENV_FILE"; then
  sed -i "s/^GIT_SHA=.*/GIT_SHA=${SHA}/" "$ENV_FILE"
else
  printf 'GIT_SHA=%s\n' "$SHA" >> "$ENV_FILE"
fi
log "GIT_SHA set to $SHA in .env"

# --- 3. build (old container keeps serving) ------------------------------

log "building image for $SHA"
compose build

# --- 4. recreate ---------------------------------------------------------

log "recreating containers"
compose up -d

# --- 5. wait for health --------------------------------------------------

log "waiting up to ${HEALTH_TIMEOUT}s for $HEALTH_URL"
ok_status='"status"[[:space:]]*:[[:space:]]*"ok"'
ok_db='"db"[[:space:]]*:[[:space:]]*"up"'

deadline=$(( $(date +%s) + HEALTH_TIMEOUT ))
body=""
healthy=0
while [ "$(date +%s)" -lt "$deadline" ]; do
  body="$(curl -fsS --max-time 5 "$HEALTH_URL" 2>/dev/null || true)"
  if printf '%s' "$body" | grep -Eq "$ok_status" &&
     printf '%s' "$body" | grep -Eq "$ok_db"; then
    healthy=1
    break
  fi
  sleep "$HEALTH_INTERVAL"
done

if [ "$healthy" -ne 1 ]; then
  warn "health did not report ok+db up within ${HEALTH_TIMEOUT}s"
  warn "last response: ${body:-<none>}"
  warn "recent app logs:"
  compose logs --tail=80 app >&2 || true
  die "deploy of $SHA is NOT verified healthy — the previous image may still be serving; investigate before retrying"
fi

log "health: ok, db up"

# --- 6. report -----------------------------------------------------------

reported="$(printf '%s' "$body" | sed -n 's/.*"sha"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')"
if [ -n "$reported" ] && [ "$reported" != "$SHA" ]; then
  warn "health reports sha '$reported' but HEAD is '$SHA' — GIT_SHA was not in the build; rebuild or check .env"
fi

log "deployed $PREV_SHA -> $SHA"
log "public check: curl -s https://chakrabortyenterprise.shop/api/health"
printf '%s\n' "$SHA"
exit 0
