import { readDigestBySlug } from "../src/lib/digestStore.ts";
import { createDigestDb } from "./pg-digest-client.mjs";

const slug = process.argv[2];
const db = createDigestDb(process.env.DRA_DATABASE_URL);
try {
  const row = await readDigestBySlug(db, slug);
  const content = row?.content ?? {};
  process.stdout.write(JSON.stringify({
    slug: row?.slug ?? null,
    headline: content.headline ?? null,
    writer_mode: row?.writer_mode ?? null,
  }));
} finally {
  await db.close();
}
