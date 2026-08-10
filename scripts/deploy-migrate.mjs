#!/usr/bin/env node
/**
 * Runs before `next build`.
 *
 * On Vercel this is what creates the tables: the deploy applies any pending
 * Drizzle migrations to DATABASE_URL, so a fresh Neon database provisions
 * itself on the first deploy with no manual step.
 *
 * Without DATABASE_URL it does nothing and exits cleanly, so `npm run build`
 * still works on a machine that has no database attached.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import process from "node:process";

// Vercel injects env vars directly; locally they live in .env.local, which
// drizzle.config.ts also reads. Load it here so `npm run build` behaves the
// same way in both places.
try {
  const { config } = await import("dotenv");
  config({ path: ".env.local", quiet: true });
  config({ path: ".env", quiet: true });
} catch {
  // dotenv is a dev dependency; if it is absent, real env vars are all we need.
}

const { DATABASE_URL, SEED_DEMO_DATA } = process.env;

function log(message) {
  console.log(`[deploy-migrate] ${message}`);
}

if (!DATABASE_URL) {
  log("DATABASE_URL is not set — skipping migrations.");
  log("The build will succeed, but the site cannot serve pages until it is set.");
  process.exit(0);
}

const { Client } = await import("pg");

async function withClient(fn) {
  const client = new Client({ connectionString: DATABASE_URL });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end().catch(() => {});
  }
}

/**
 * A database created with `drizzle-kit push` has the tables but no migration
 * history, so `drizzle-kit migrate` would try to CREATE TABLE over the top and
 * fail. Detect that case and record the initial migration as already applied,
 * so only genuinely new migrations run.
 */
async function baselineIfPushed(client) {
  const { rows: tableRows } = await client.query(
    `select to_regclass('public.deals') is not null as has_schema,
            to_regclass('drizzle.__drizzle_migrations') is not null as has_history`,
  );
  const { has_schema: hasSchema, has_history: hasHistory } = tableRows[0];

  if (!hasSchema) return false; // Brand-new database: let migrate do everything.

  if (hasHistory) {
    const { rows } = await client.query(
      "select count(*)::int as n from drizzle.__drizzle_migrations",
    );
    if (rows[0].n > 0) return false; // Already tracked: nothing to baseline.
  }

  const journal = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8"));
  const initial = journal.entries.find((entry) => entry.idx === 0);
  if (!initial) return false;

  const sql = readFileSync(`drizzle/${initial.tag}.sql`, "utf8");
  const hash = createHash("sha256").update(sql).digest("hex");

  await client.query("create schema if not exists drizzle");
  await client.query(
    `create table if not exists drizzle.__drizzle_migrations (
       id serial primary key,
       hash text not null,
       created_at bigint
     )`,
  );
  await client.query(
    "insert into drizzle.__drizzle_migrations (hash, created_at) values ($1, $2)",
    [hash, initial.when],
  );

  log(`Existing schema detected — baselined at '${initial.tag}'.`);
  return true;
}

try {
  await withClient(baselineIfPushed);
} catch (error) {
  log(`Could not inspect the database: ${error.message}`);
  process.exit(1);
}

log("Applying database migrations…");
const migrate = spawnSync("npx", ["drizzle-kit", "migrate"], {
  stdio: "inherit",
  env: process.env,
});

if (migrate.status !== 0) {
  log("Migrations failed. Check that DATABASE_URL is correct and reachable.");
  process.exit(migrate.status ?? 1);
}
log("Schema is up to date.");

/**
 * Optional demo content, gated on an env var *and* on the deals table being
 * empty — the seed truncates every table, so it must never fire twice or touch
 * a database that has picked up real posts.
 */
if (SEED_DEMO_DATA !== "true") {
  process.exit(0);
}

let existingDeals = 0;
try {
  existingDeals = await withClient(async (client) => {
    const { rows } = await client.query("select count(*)::int as n from deals");
    return rows[0]?.n ?? 0;
  });
} catch (error) {
  log(`Could not check for existing deals, skipping seed: ${error.message}`);
  process.exit(0);
}

if (existingDeals > 0) {
  log(`SEED_DEMO_DATA is set but the database already has ${existingDeals} deals — skipping seed.`);
  process.exit(0);
}

log("Database is empty and SEED_DEMO_DATA=true — loading sample deals…");
const seed = spawnSync("npx", ["tsx", "src/lib/db/seed.ts"], {
  stdio: "inherit",
  env: process.env,
});

if (seed.status !== 0) {
  log("Seeding failed, but the schema is in place — continuing with the build.");
}
