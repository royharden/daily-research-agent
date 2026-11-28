import { replayRecordedRun } from "../src/lib/offlineReplay.ts";

const run = replayRecordedRun("ai-agents-digest");
if (!run || !run.headline || run.keptUrls.length === 0) {
  console.error("offline replay produced an empty digest or keeper set");
  process.exit(1);
}
console.log(JSON.stringify({
  skill: run.skillSlug,
  headline: run.headline,
  keptUrls: run.keptUrls,
  bulletUrls: run.bulletUrls,
}));
