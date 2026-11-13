import assert from "node:assert/strict";
import test from "node:test";
import { findDemoRun } from "../src/lib/demoData.ts";
import { replayRecordedRun } from "../src/lib/offlineReplay.ts";

test("recorded offline replay ranks fixtures and returns the recorded digest", () => {
  const recorded = findDemoRun("ai-agents-digest");
  const replay = replayRecordedRun("ai-agents-digest");
  assert.ok(recorded);
  assert.ok(replay);
  assert.equal(replay.headline, recorded.digest.headline);
  assert.ok(replay.headline.length > 20);
  assert.ok(replay.keptUrls.length > 0);
  assert.equal(replay.scored, recorded.items.length);
  for (const url of recorded.digest.bullets.map((bullet) => bullet.item_url)) {
    assert.ok(recorded.items.some((item) => item.url === url), url);
  }
  assert.ok(replay.keptUrls.includes("https://arxiv.org/abs/2609.12345"));
  assert.ok(replay.bulletUrls.includes("https://arxiv.org/abs/2609.12345"));
});
