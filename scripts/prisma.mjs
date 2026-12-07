#!/usr/bin/env node
/**
 * Prisma CLI wrapper that selects the schema (and therefore the migration
 * folder) from DATABASE_PROVIDER.
 *
 * Prisma does not allow `provider` to be set from an env var, so we keep two
 * schemas that are identical except for the datasource provider:
 *
 *   DATABASE_PROVIDER=sqlite      -> prisma/schema.prisma          + prisma/migrations
 *   DATABASE_PROVIDER=postgresql  -> prisma/postgres/schema.prisma + prisma/postgres/migrations
 *
 * Prisma discovers the `migrations/` directory as a sibling of whatever schema
 * file we pass via `--schema`, so pointing at the Postgres schema is enough to
 * deploy/seed the Postgres migration set. Local dev and the verification loop
 * use the SQLite schema by default (no env var needed).
 *
 * Usage: node scripts/prisma.mjs <prisma args...>
 *   e.g. node scripts/prisma.mjs migrate deploy
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import process from "node:process";

const normalise = (value) => {
  const v = (value ?? "").trim().toLowerCase();
  if (v === "postgres" || v === "postgresql" || v === "pg") return "postgresql";
  return "sqlite";
};

const provider = normalise(process.env.DATABASE_PROVIDER);
const schema =
  provider === "postgresql"
    ? path.join("prisma", "postgres", "schema.prisma")
    : path.join("prisma", "schema.prisma");

if (!existsSync(schema)) {
  console.error(`Prisma schema not found: ${schema}`);
  process.exit(1);
}

const prismaCli = path.join(
  process.cwd(),
  "node_modules",
  "prisma",
  "build",
  "index.js"
);
if (!existsSync(prismaCli)) {
  console.error(`Prisma CLI not found at ${prismaCli} — run npm install.`);
  process.exit(1);
}

const passthrough = process.argv.slice(2);
// Respect an explicit --schema the caller passed; otherwise inject ours.
const hasSchema = passthrough.some(
  (arg) => arg === "--schema" || arg.startsWith("--schema=")
);
const args = hasSchema ? passthrough : [...passthrough, "--schema", schema];

const result = spawnSync(process.execPath, [prismaCli, ...args], {
  stdio: "inherit",
  env: process.env,
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}
process.exit(result.status ?? 1);
