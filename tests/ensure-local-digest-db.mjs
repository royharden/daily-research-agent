import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createDigestDb } from "./pg-digest-client.mjs";

const PORT = process.env.DRA_S0_PORT || "25900";
const PASSWORD = "dra-local-only";
const CONTAINER = "boltdra-conv-s0-s0";
export const databaseUrl = `postgres://postgres:${PASSWORD}@127.0.0.1:${PORT}/morning_brief`;

function docker(args) {
  return execFileSync("docker", args, { encoding: "utf8" });
}

function containerState() {
  try {
    return docker(["inspect", "-f", "{{.State.Running}}", CONTAINER]).trim();
  } catch {
    return "missing";
  }
}

export async function ensureDigestDatabase() {
  const state = containerState();
  if (state === "false") docker(["start", CONTAINER]);
  if (state === "missing") {
    docker([
        "run", "-d", "--name", CONTAINER,
        "--label", "agentports.project=boltdra",
        "--label", "agentports.instance=conv-s0",
        "--label", "agentports.owner=0311_Grok_Grok47_SFCONV_DL_SFCONV-DL41",
        "-p", `127.0.0.1:${PORT}:5432`,
        "-e", `POSTGRES_PASSWORD=${PASSWORD}`,
        "-e", "POSTGRES_DB=morning_brief",
        "postgres:16",
      ]);
  }
  const db = createDigestDb(databaseUrl);
  let ready = false;
  let lastError = "database did not become ready";
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      await db.pool.query("select 1");
      ready = true;
      break;
    } catch (error) {
      lastError = error.message;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  if (!ready) {
    await db.close();
    throw new Error(lastError);
  }
  const existing = await db.pool.query("select to_regclass('public.digests') as name");
  if (!existing.rows[0].name) {
    await db.pool.query(`
      DO $$ BEGIN
        IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
        IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
        IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role NOLOGIN BYPASSRLS; END IF;
      END $$;
    `);
    const sql = readFileSync(new URL("../supabase/migrations/20261010050827_create_morning_brief_schema.sql", import.meta.url), "utf8");
    await db.pool.query(sql);
  }
  await db.close();
  return databaseUrl;
}
