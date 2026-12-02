import "server-only";
import { prisma } from "./client";
import { embedQuery, toVectorLiteral } from "@/lib/ai/embed";

/**
 * Ranked search over public profiles. All values are bound parameters
 * (Prisma tagged templates); the consent rule is repeated in every SQL
 * statement and re-applied by the caller via publicProfileWhere().
 */

export function looksSemantic(q: string): boolean {
  return q.trim().split(/\s+/).length >= 3 || q.trim().endsWith("?");
}

type Scored = { id: string; score: number };

/** Full-text match; `fuzzy` adds trigram similarity so short queries survive typos ("pyton"). */
async function keywordSearch(q: string, fuzzy = true): Promise<Scored[]> {
  return prisma.$queryRaw<Scored[]>`
    SELECT id,
           (ts_rank(to_tsvector('english', "searchText"), websearch_to_tsquery('english', ${q}))
            + word_similarity(${q}, "searchText"))::float8 AS score
    FROM "Profile"
    WHERE "directoryConsent" = true AND status = 'PUBLISHED'
      AND (to_tsvector('english', "searchText") @@ websearch_to_tsquery('english', ${q})
           OR (${fuzzy} AND word_similarity(${q}, "searchText") > 0.35))
    ORDER BY score DESC
    LIMIT 200`;
}

async function semanticSearch(q: string): Promise<Scored[]> {
  const vec = toVectorLiteral(await embedQuery(q));
  return prisma.$queryRaw<Scored[]>`
    SELECT id, (1 - (embedding <=> ${vec}::vector))::float8 AS score
    FROM "Profile"
    WHERE "directoryConsent" = true AND status = 'PUBLISHED' AND embedding IS NOT NULL
    ORDER BY embedding <=> ${vec}::vector
    LIMIT 100`;
}

/**
 * Blend: 0.6 semantic + 0.4 keyword (keyword normalised to 0..1).
 * Gemini similarities are compressed (~0.4–0.7 for everything), so a fixed floor
 * lets every profile through. A semantic-only hit counts when it is within
 * `margin` of the best match AND the best match clearly beats the median profile;
 * a flat spread means nothing really matched.
 * ponytail: margin calibrated on gemini-embedding-001 @1536 dims against the seed
 * profiles; re-measure if EMBEDDING_MODEL changes.
 */
export function blend(keyword: Scored[], semantic: Scored[], margin = 0.04): string[] {
  const maxK = Math.max(1e-9, ...keyword.map((k) => k.score));
  const scores = new Map<string, number>();
  for (const k of keyword) scores.set(k.id, 0.4 * (k.score / maxK));
  const sims = semantic.map((s) => s.score).sort((a, b) => b - a);
  const top = sims[0] ?? 0;
  const signal = top - (sims[Math.floor(sims.length / 2)] ?? top) >= margin;
  for (const s of semantic) {
    if (!(signal && s.score >= top - margin) && !scores.has(s.id)) continue;
    scores.set(s.id, (scores.get(s.id) ?? 0) + 0.6 * s.score);
  }
  return [...scores.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

export async function searchProfileIds(q: string): Promise<{ ids: string[]; mode: "keyword" | "semantic" }> {
  if (!looksSemantic(q)) return { ids: (await keywordSearch(q)).map((k) => k.id), mode: "keyword" };
  try {
    // Long queries: fuzzy trigram matching is noise ("students who know python" fuzzy-matches
    // students without Python), so only real full-text hits join the semantic matches.
    const [exact, semantic] = await Promise.all([keywordSearch(q, false), semanticSearch(q)]);
    return { ids: blend(exact, semantic), mode: "semantic" };
  } catch {
    // Embedding failed or timed out: fall back silently to (fuzzy) keyword results.
    return { ids: (await keywordSearch(q)).map((k) => k.id), mode: "keyword" };
  }
}

/** Store a profile's embedding (called on publish; failures are non-fatal). */
export async function storeEmbedding(profileId: string, embedding: number[] | null): Promise<void> {
  if (embedding === null) {
    await prisma.$executeRaw`UPDATE "Profile" SET embedding = NULL WHERE id = ${profileId}`;
    return;
  }
  const vec = toVectorLiteral(embedding);
  await prisma.$executeRaw`UPDATE "Profile" SET embedding = ${vec}::vector WHERE id = ${profileId}`;
}
