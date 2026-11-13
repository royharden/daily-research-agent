import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { publishMockDigest } from "../src/lib/digestStore.ts";
import { createDigestDb } from "./pg-digest-client.mjs";
import { databaseUrl, ensureDigestDatabase } from "./ensure-local-digest-db.mjs";

test("published digest is readable from a new process", async () => {
  await ensureDigestDatabase();
  const db = createDigestDb(databaseUrl);
  try {
    const skill = await db.pool.query(
      "insert into skills (slug, name, markdown) values ($1, $2, $3) returning id",
      [`journey-${Date.now().toString(36)}`, "AI agents digest", "---\nname: AI agents digest\n---\n"]
    );
    const published = await publishMockDigest(db, {
      skillId: skill.rows[0].id,
      skillName: "AI agents digest",
      items: [{
        title: "AgentGraph 2.0: durable state machines for multi-agent workflows",
        url: "https://github.com/someorg/agentgraph/releases/tag/v2.0",
        source: "rss",
        summary: "Release adds checkpointed agent state.",
        kind: "release",
      }],
    });
    assert.ok(!("error" in published));
    assert.equal(published.writer_mode, "mock");
    assert.equal(published.content.headline, "AI agents digest: 1 picks for this morning");
    const child = spawnSync(process.execPath, ["--experimental-strip-types", "tests/read-digest-child.mjs", published.slug], {
      cwd: fileURLToPath(new URL("..", import.meta.url)),
      env: { ...process.env, DRA_DATABASE_URL: databaseUrl },
      encoding: "utf8",
    });
    assert.equal(child.status, 0, child.stderr || child.stdout);
    const readBack = JSON.parse(child.stdout);
    assert.equal(readBack.slug, published.slug);
    assert.equal(readBack.headline, published.content.headline);
    assert.equal(readBack.writer_mode, "mock");
  } finally {
    await db.close();
  }
});
