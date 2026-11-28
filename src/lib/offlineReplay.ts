// Offline replay: recorded fixture items go through the shipped ranker.
// The digest text is the recorded product outcome for that skill.
import { findDemoRun } from "./demoData.ts";
import { rankAndKeep, type JevAnswers, type RankItem } from "../../supabase/functions/_shared/ranking.ts";

export function replayRecordedRun(skillSlug: string) {
  const recorded = findDemoRun(skillSlug);
  if (!recorded) return null;
  const items: RankItem[] = recorded.items.map((item) => ({
    url: item.url,
    title: item.title,
    source: item.source,
    summary: item.summary,
  }));
  const answers = new Map<string, JevAnswers>();
  for (const item of recorded.items) {
    answers.set(item.url, {
      relevance: item.relevance ?? 0,
      substance: item.substance ?? 0,
      skip_p: item.skip_p ?? 0,
      kind: item.kind ?? "",
      jev: true,
    });
  }
  const ranked = rankAndKeep(items, answers, 6, { recentTitles: [], recentUrls: [] });
  const kept = ranked.filter((candidate) => candidate.kept);
  return {
    skillSlug,
    digest: recorded.digest,
    headline: recorded.digest.headline,
    keptUrls: kept.map((candidate) => candidate.item.url),
    recordedKeptUrls: recorded.items.filter((item) => item.kept).map((item) => item.url),
    bulletUrls: recorded.digest.bullets.map((bullet) => bullet.item_url),
    scored: recorded.items.filter((item) => typeof item.score === "number").length,
  };
}
