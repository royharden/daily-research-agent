// Durable digest write/read used by the write-digest edge function and the app.
// The database client is the Supabase client (or a test double with the same calls).

export interface DigestItem {
  title: string;
  url: string;
  source: string;
  summary: string;
  kind: string;
}

export interface DigestContent {
  headline: string;
  bullets: { text: string; item_url: string }[];
  full_read: { item_url: string; why: string } | null;
  themes: string[];
}

type MaybeSingle = PromiseLike<{ data: any; error: { message?: string } | null }>;

export type DigestDb = {
  from: (table: string) => {
    insert: (row: Record<string, unknown>) => { select: () => { maybeSingle: () => MaybeSingle } };
    select: (columns?: string) => { eq: (column: string, value: string) => { maybeSingle: () => MaybeSingle } };
  };
};

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return s.slice(0, max - 1) + "…";
}

export function mockDigest(skillName: string, items: DigestItem[]): DigestContent {
  const top = items[0];
  return {
    headline: `${skillName}: ${items.length} picks for this morning`,
    bullets: items.map((it) => ({
      text: `${it.title}${it.summary ? ` — ${truncate(it.summary, 140)}` : ""}`,
      item_url: it.url,
    })),
    full_read: top ? { item_url: top.url, why: "Highest-ranked item by relevance and substance." } : null,
    themes: [...new Set(items.map((i) => i.kind))].slice(0, 3),
  };
}

export async function saveDigestContent(
  db: any,
  args: { skillId: string; runId: string | null; content: DigestContent; writerMode: "llm" | "mock" }
): Promise<{ slug: string; content: DigestContent; writer_mode: "llm" | "mock" } | { error: string }> {
  const slug = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const { data, error } = await db
    .from("digests")
    .insert({
      slug,
      run_id: args.runId,
      skill_id: args.skillId,
      content: args.content,
      writer_mode: args.writerMode,
    })
    .select()
    .maybeSingle();
  if (error || !data) return { error: "could not save digest" };
  const savedSlug = typeof data.slug === "string" ? data.slug : slug;
  return { slug: savedSlug, content: args.content, writer_mode: args.writerMode };
}

export async function publishMockDigest(
  db: any,
  input: { skillId: string; skillName: string; items: DigestItem[]; runId?: string | null }
): Promise<{ slug: string; content: DigestContent; writer_mode: "mock" } | { error: string }> {
  if (!input.skillId || !Array.isArray(input.items) || input.items.length === 0) {
    return { error: "skill_id and items required" };
  }
  const content = mockDigest(input.skillName, input.items);
  const saved = await saveDigestContent(db, {
    skillId: input.skillId,
    runId: input.runId ?? null,
    content,
    writerMode: "mock",
  });
  if ("error" in saved) return saved;
  return { slug: saved.slug, content: saved.content, writer_mode: "mock" as const };
}

export async function readDigestBySlug(db: any, slug: string): Promise<any | null> {
  const { data, error } = await db.from("digests").select("*").eq("slug", slug).maybeSingle();
  if (error || !data) return null;
  return data;
}
