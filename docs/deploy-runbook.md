# Production runbook — chakrabortyenterprise.shop

Operational reference for the **live** ExamPrep Bengal deployment: where everything
lives, how to ship a change, how to back out of one, how to restore data, and what
to check in the first ten minutes after a deploy.

Everything below is the state of the running box, not a plan. If a command here
disagrees with the server, the server is right — fix this file.
Background on the image, migrations and the two database paths lives in
[deployment.md](./deployment.md); this document is the on-call view.

---

## 1. Server at a glance

| Item | Value |
| --- | --- |
| Host | `root@65.20.72.158` (Vultr) |
| OS | Ubuntu 24.04.5 LTS |
| Size | 4 vCPU / 7.9 GB RAM / 150 GB disk |
| Access | SSH key only (no password login) |
| Firewall | `ufw` — allows **22, 80, 443 only** |
| Domain | `chakrabortyenterprise.shop`, `www.chakrabortyenterprise.shop` |
| DNS | BigRock — `A` and `AAAA` records pointed at this box |
| TLS | certbot / Let's Encrypt, auto-renew enabled; `http` → `https` redirect |
| App root | `/opt/examprep` — a git clone of `master` |
| Runtime | Docker Compose: Next.js app + PostgreSQL 16 |
| Clock | container *and* host run **UTC**; cron times below are quoted in both UTC and IST |

```bash
ssh root@65.20.72.158
```

### Containers and volumes

| Container | Image | Notes |
| --- | --- | --- |
| `examprep-app-1` | built locally from this repo | Next.js server, healthcheck `/api/health`, runs as **non-root uid 1001** |
| `examprep-db-1` | `postgres:16-alpine` | data in volume `pgdata` |

Named volumes: `pgdata` (database) and `uploads` (uploaded question images,
mounted at `/app/public/questions`). Both survive `up -d`, `build` and container
recreates; only `docker compose down -v` destroys them — **never run that here.**

### Ports — why the override file exists

Host port `3000` has a stale kernel binding on this machine and cannot be
claimed. The deployed stack therefore publishes the app on
`127.0.0.1:3100` and nginx talks to that:

```
internet :443 → nginx (TLS) → 127.0.0.1:3100 → app container :3000
```

That remap lives in **`docker-compose.override.yml`**, which is *untracked and
exists only on the server*. It overrides the published port with Compose's
`!override` tag:

```yaml
services:
  app:
    ports: !override
      - "127.0.0.1:3100:3000"
```

Consequences you must respect:

- **Every** compose command must pass both files, in this order:
  ```bash
  docker compose -f docker-compose.prod.yml -f docker-compose.override.yml <cmd>
  ```
  Running `docker compose -f docker-compose.prod.yml up -d` alone re-publishes
  on `:3000`, collides with the stale binding and takes the site down.
- The override file is **not in git**. It is not a backup candidate for a
  `git clean`; if it is ever lost, recreate it from the snippet above.
- Nothing is exposed publicly except nginx. The app container is reachable only
  from `127.0.0.1`.

### nginx

Site config: `/etc/nginx/sites-available/examprep` (symlinked into
`sites-enabled`), upstream `127.0.0.1:3100`, TLS certificates managed by
certbot. After editing:

```bash
nginx -t && systemctl reload nginx
```

**The proxy must overwrite the client-IP headers** — the app's login throttle
and the anonymous question reports both key on the IP, so a header a client can
choose is worthless. The snippet (inside `server { ... }`, in the
`location /` block):

```nginx
proxy_set_header X-Real-IP        $remote_addr;   # always overwrite, never $http_x_real_ip
proxy_set_header X-Forwarded-For  $remote_addr;   # single hop: drop whatever the client sent
proxy_set_header X-Forwarded-Proto https;
proxy_set_header Host             $host;
```

`clientIp()` in `src/lib/client-ip.ts` reads `X-Real-IP` first, then the **last**
`X-Forwarded-For` hop; with the two lines above there is only ever one hop. This
is only safe together with the loopback-only `ports:` binding in
`docker-compose.prod.yml` — if the container is reachable at `:3000` from
outside, anyone can forge the header and the throttle is decorative.

---

## 2. Filesystem layout

```
/opt/examprep/                     git clone of master (app root)
├── .env                           secrets — mode 600, NEVER committed
├── docker-compose.prod.yml        tracked
├── docker-compose.override.yml    UNTRACKED, server-only (port remap)
├── backup.sh                      pg_dump wrapper, run by cron
├── scripts/deploy.sh              deploy entry point (this repo)
├── prisma/                        schema + migrations
└── src/                           Next.js app

/opt/backups/                      examprep-<timestamp>.sql.gz, 14 kept
/root/examprep-admin.txt           ADMIN password, mode 600
/etc/nginx/sites-available/examprep
/etc/cron.d/examprep               cron table
/var/log/examprep-daily.log
/var/log/examprep-weekly.log
/var/log/examprep-backup.log
/var/log/examprep-health.log
```

---

## 3. Secrets

| Where | What | Handling |
| --- | --- | --- |
| `/opt/examprep/.env` | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `APP_PORT`, `GIT_SHA`, `IMPORT_TOKEN`, `IMPORT_TOKEN_LABEL`, `NEXT_PUBLIC_SITE_URL` | mode `600`, root-owned. **Never commit, never paste into a ticket, never echo into a log.** |
| `/root/examprep-admin.txt` | password for the `ADMIN` user `debashis.mca@gmail.com` | mode `600`. Read it with `sudo cat` when you actually need it; do not copy it into chat or email. |

`NEXT_PUBLIC_SITE_URL=https://chakrabortyenterprise.shop` — changing it requires
a **rebuild**, not just a restart, because `NEXT_PUBLIC_*` is inlined at build time.

Inspect keys without printing values:

```bash
sudo stat -c '%a %U:%G %n' /opt/examprep/.env
sudo cut -d= -f1 /opt/examprep/.env          # names only
```

`.env` is loaded by Compose (`env_file:`) and is what the containers read; it is
not exported into your shell. The seed and content scripts run *inside* the app
container, so they inherit it.

---

## 4. Deploying

### 4.1 The script (preferred)

`scripts/deploy.sh` in this repository does exactly the sequence in 4.2, fails
closed, and waits for health before returning. Copy it to the server (or run it
from the clone once it is on `master`):

```bash
ssh root@65.20.72.158
/opt/examprep/scripts/deploy.sh
```

It is idempotent: re-running it on an unchanged `master` rebuilds the same SHA,
recreates the container and prints the same SHA. It refuses to start when
`/opt/examprep/.env` is missing, and it **never** runs the seed.

Knobs (environment variables, all optional):

| Var | Default | Purpose |
| --- | --- | --- |
| `APP_DIR` | `/opt/examprep` | clone location |
| `HEALTH_TIMEOUT` | `180` | seconds to wait for `/api/health` |
| `HEALTH_URL` | `http://127.0.0.1:${APP_PORT}/api/health` | what to poll |

### 4.2 The manual procedure (what the script runs)

This exact sequence is the one that works on this box:

```bash
cd /opt/examprep
git pull
SHA=$(git rev-parse --short HEAD)
sed -i "s/^GIT_SHA=.*/GIT_SHA=$SHA/" .env
docker compose -f docker-compose.prod.yml -f docker-compose.override.yml build
docker compose -f docker-compose.prod.yml -f docker-compose.override.yml up -d
```

Then verify:

```bash
curl -s https://chakrabortyenterprise.shop/api/health
# expect {"status":"ok","db":"up","sha":"<SHA>", ...}
```

Notes:

- The app entrypoint runs **`prisma migrate deploy` on boot**, so schema changes
  apply automatically and idempotently. There is no separate migrate step, and
  there must be no `db push` against production.
- `GIT_SHA` is baked into the image as a build arg *and* read at runtime; setting
  it before `build` is what makes `/api/health` report the deployed commit.
- The build happens **before** `up -d`, so a compile failure leaves the old
  container serving traffic.
- Deploy as `root`: `.env` is `600` and Docker needs the socket.

### 4.3 Rolling back

Migrations are forward-only, so rollback has two shapes:

**Code-only rollback** (the release contains no schema change) — move the clone
back one commit and redeploy the same way:

```bash
cd /opt/examprep
git log --oneline -5                       # pick the previous good SHA
git checkout <previous-sha>                # detached; fine for a hotfix
SHA=$(git rev-parse --short HEAD)
sed -i "s/^GIT_SHA=.*/GIT_SHA=$SHA/" .env
docker compose -f docker-compose.prod.yml -f docker-compose.override.yml build
docker compose -f docker-compose.prod.yml -f docker-compose.override.yml up -d
curl -s https://chakrabortyenterprise.shop/api/health
```

Afterwards return the clone to the branch: `git checkout master && git pull`.

**Rollback across a migration** — the old code cannot read a schema the new
migration already changed. Restore the pre-deploy dump (§5) and check out the
matching SHA. This is why every deploy is preceded by a backup; if you need one
*right now* rather than at 02:00 IST, run `/opt/examprep/backup.sh` first.

---

## 5. Backup and restore

### Backups

`/opt/examprep/backup.sh` runs from cron at **20:30 UTC = 02:00 IST** and does:

```
pg_dump | gzip  →  /opt/backups/<name>.sql.gz
```

retaining the **14** most recent files (two weeks of dumps).

```bash
ls -lh /opt/backups | tail -5
sudo tail -20 /var/log/examprep-backup.log
```

Take an out-of-band dump before anything risky (restore, migration surgery,
manual SQL):

```bash
sudo /opt/examprep/backup.sh
```

### Restore

```bash
gunzip -c /opt/backups/<file>.sql.gz | \
  docker compose -f docker-compose.prod.yml -f docker-compose.override.yml \
  exec -T db psql -U examprep -d examprep
```

Do this **with the app stopped** (or against a fresh volume), otherwise live
connections will write over the restored rows:

```bash
cd /opt/examprep
docker compose -f docker-compose.prod.yml -f docker-compose.override.yml stop app
gunzip -c /opt/backups/<file>.sql.gz | \
  docker compose -f docker-compose.prod.yml -f docker-compose.override.yml \
  exec -T db psql -U examprep -d examprep
docker compose -f docker-compose.prod.yml -f docker-compose.override.yml start app
curl -s https://chakrabortyenterprise.shop/api/health
```

Restoring onto an empty volume (disaster recovery) works the same way: bring up
`db` only, restore, then `up -d` the app — the entrypoint re-runs
`prisma migrate deploy` and finds the schema already at head.

Uploaded images are **not** in the SQL dump; they live in the `uploads` volume.
Back that up separately if image loss would matter.

---

## 6. Cron

`/etc/cron.d/examprep` — one file, no `crontab -e`. The clock is UTC; the IST
column is for humans.

| UTC | IST | Schedule | Job | Log |
| --- | --- | --- | --- | --- |
| `00:30` | `06:00` | daily | `npm run daily:build` — today's daily quiz | `/var/log/examprep-daily.log` |
| `Sun 23:30` | `Mon 05:00` | weekly | `npm run weekly:build` — this ISO week's mock | `/var/log/examprep-weekly.log` |
| `20:30` | `02:00` (next day) | daily | `/opt/examprep/backup.sh` → `pg_dump | gzip`, keep 14 | `/var/log/examprep-backup.log` |
| every 5 min | every 5 min | watchdog | restarts the app container when `http://127.0.0.1:3100/api/health` stops answering | `/var/log/examprep-health.log` |

The content builders are idempotent (keyed on `(examId, date)` /
`(examId, isoWeek)`), so a re-run prints `exists … — skipped` rather than
duplicating rows. The watchdog only restarts `app`; it does not touch `db`.

Check and test:

```bash
cat /etc/cron.d/examprep
systemctl status cron --no-pager
sudo tail -20 /var/log/examprep-health.log
```

The cron file is managed by hand on the server and is **not** in git. Changes to
it are a server change, not a deploy.

---

## 7. Logs and health

```bash
cd /opt/examprep
DC="docker compose -f docker-compose.prod.yml -f docker-compose.override.yml"

$DC ps                                   # both services Up / healthy?
$DC logs --tail=200 app                  # app stdout/stderr
$DC logs --tail=100 db
sudo tail -50 /var/log/nginx/error.log
sudo tail -50 /var/log/examprep-{daily,weekly,backup,health}.log
curl -s https://chakrabortyenterprise.shop/api/health
```

Health payload:

```
200 {"status":"ok","db":"up","sha":"abc1234","uptimeSec":42,"latencyMs":3}
503 {"status":"degraded","db":"down","sha":"abc1234","error":"…"}
```

`db:"down"` means the app cannot reach Postgres — check `examprep-db-1` first,
not the app. `sha` must equal `git rev-parse --short HEAD` in `/opt/examprep`;
if it does not, `GIT_SHA` was not set before `build` and the reported SHA is
stale (harmless to traffic, misleading during an incident).

---

## 8. Two deploy bugs already fixed — do not reintroduce them

Both cost real production time. They are listed because the fix is easy to undo
in a well-meaning "clean up the image" change.

### 8.1 The runtime image silently lacked `tsx`

`tsx` is a devDependency. A production image built with `npm ci --omit=dev`
therefore had no `tsx`, so `npm run db:seed`, `npm run daily:build` and
`npm run weekly:build` **worked locally and failed on the server** — with a
generic "command not found / module not found" that pointed nowhere near the
Dockerfile.

- The runtime stage must keep `tsx` (and the `tsx`-driven `db:*`/`daily:*`
  scripts must stay runnable inside the container — that is how cron invokes
  them).
- Symptom to recognise: content builders fail on the server only. First question
  is always `$DC exec app npx tsx --version`.
- Regression test: build the image and run `npm run daily:build` inside it
  before shipping Dockerfile changes.

### 8.2 Raw SQL with unquoted camelCase identifiers breaks on Postgres

The SQLite path tolerated `t.questionId`; Postgres folds unquoted identifiers to
lowercase, so the same query dies with `column t.questionid does not exist` (or
`relation "question" does not exist`). This bit the seed / text-migration path.

- **Use the Prisma client** for anything with camelCase columns or model names.
- If raw SQL is genuinely unavoidable, quote every identifier
  (`"questionId"`, `"Question"`).
- Migration/seed SQL must be valid on Postgres first — production is the
  Postgres path (`DATABASE_PROVIDER=postgresql`), local dev is usually SQLite,
  which is exactly why this class of bug escapes local testing.

---

## 9. Seeding (rarely, deliberately)

The seed refuses to run with `NODE_ENV=production` unless `SEED_FORCE=1`:

```bash
cd /opt/examprep
docker compose -f docker-compose.prod.yml -f docker-compose.override.yml \
  exec -T -e SEED_FORCE=1 app npm run db:seed
```

**Never** add `SEED_DEMO=1` on production — it injects templated demo questions
and sample current-affairs digests into the live catalogue.

The seed is not part of a deploy. It is run once on a fresh instance, and the
resulting `ADMIN` user (`debashis.mca@gmail.com`) already exists here; its
password is in `/root/examprep-admin.txt`.

---

## 10. First 10 minutes after a deploy

Work top to bottom; each line is a command and its pass condition.

1. **Deploy finished clean.** Script exited 0 (or `up -d` returned without
   error). On a script failure, read the tail it prints and **do not** retry
   blindly — the old container is still serving.
2. **Both containers up.**
   ```bash
   docker compose -f docker-compose.prod.yml -f docker-compose.override.yml ps
   ```
   `app` and `db` both `Up`, `app` reports `(healthy)`.
3. **Health says ok, db up, and the SHA is the one you deployed.**
   ```bash
   curl -s https://chakrabortyenterprise.shop/api/health
   ```
   `status:"ok"`, `db:"up"`, `sha` == `git -C /opt/examprep rev-parse --short HEAD`.
4. **TLS and redirect still work.**
   ```bash
   curl -sI https://chakrabortyenterprise.shop | head -1          # 200/30x, not 502
   curl -sI http://chakrabortyenterprise.shop | grep -i location  # → https://…
   ```
5. **Migrations applied on boot.** `docker compose … logs app | grep -i migrat`
   shows `No pending migrations` or the applied list, no `P3009`/`P3018`.
6. **App logs are quiet.** `docker compose … logs --tail=100 app` — no stack
   traces, no `ECONNREFUSED db:5432`, no unhandled rejections.
7. **Walk the site as a user:** home → an exam → start a daily quiz → submit one
   answer → open a question with an image (proves the `uploads` volume).
8. **Admin login works** with the credentials in `/root/examprep-admin.txt`
   (`debashis.mca@gmail.com`) — this is the check that catches a broken session
   cookie or a bad `NEXT_PUBLIC_SITE_URL`.
9. **Content jobs still runnable** (the `tsx` regression, §8.1):
   ```bash
   docker compose -f docker-compose.prod.yml -f docker-compose.override.yml \
     exec -T app npx tsx --version
   ```
10. **Watchdog is armed,** then leave it alone:
    ```bash
    sudo grep -c examprep /etc/cron.d/examprep     # expected entries present
    sudo tail -5 /var/log/examprep-health.log
    ```
11. **Backups are current:** `ls -lh /opt/backups | tail -3` — newest dump is
    from the last 24 h (`20:30 UTC`). If the deploy was risky and no dump exists
    from today, run `sudo /opt/examprep/backup.sh` now.

If any of 2–6 fails: stop, capture `logs --tail=200 app`, and roll back per §4.3.
Do not "fix forward" on a site that is serving 502s.

---

## 11. Quick answers

| Symptom | First move |
| --- | --- |
| Site 502 | `curl -s http://127.0.0.1:3100/api/health`; if that fails, `$DC ps` and `$DC logs --tail=200 app` |
| Site 502, app healthy on `:3000` | the override file was not passed — check `$DC ps` port mapping is `127.0.0.1:3100->3000` |
| `db:"down"` | `$DC ps db`, `$DC logs --tail=100 db`; disk full is the usual cause (`df -h`) |
| `sha` does not change after deploy | `GIT_SHA` not set before `build`; re-run `scripts/deploy.sh` |
| Daily/weekly job failed | `$DC exec app npx tsx --version` (see §8.1), then the log file for that job |
| Disk pressure | `df -h /`, `docker system df`; prune old images/backups — never `down -v` |

---

## 12. Guardrails

- Both compose files, always, in that order.
- Never commit `.env`, `docker-compose.override.yml`, or dumps.
- Never `db push` in production; migrations go through `migrate deploy`.
- Never `docker compose down -v` — it deletes `pgdata` and `uploads`.
- Never run the seed with `SEED_DEMO=1` here.
- Change the cron file and nginx config on the server deliberately; they are not
  in git and are not deployed by `scripts/deploy.sh`.
