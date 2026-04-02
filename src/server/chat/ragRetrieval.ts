import { getDb } from "@/server/db";
import { getSequelize } from "@/server/db/sequelize";

import { embeddingModel, getOpenAI } from "./openaiClient";

export type RetrievedChunk = {
  chunkKey: string;
  sourceType: string;
  sourceId: string;
  locale: string;
  text: string;
  distance: number;
};

const DEFAULT_TOP_K = 10;
const DEFAULT_MAX_DISTANCE = 0.78;

function maxDistanceFromEnv(): number {
  const raw = process.env.CHAT_RAG_MAX_DISTANCE?.trim();
  if (!raw) return DEFAULT_MAX_DISTANCE;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 && n <= 2 ? n : DEFAULT_MAX_DISTANCE;
}

function topKFromEnv(): number {
  const raw = process.env.CHAT_RAG_TOP_K?.trim();
  if (!raw) return DEFAULT_TOP_K;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 && n <= 30 ? n : DEFAULT_TOP_K;
}

export function isUndefinedTableError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { parent?: { code?: string }; original?: { code?: string } };
  return e.parent?.code === "42P01" || e.original?.code === "42P01";
}

export async function embedQueryText(text: string): Promise<number[]> {
  const trimmed = text.trim().slice(0, 8000);
  if (trimmed.length === 0) {
    return [];
  }
  const openai = getOpenAI();
  const res = await openai.embeddings.create({
    model: embeddingModel(),
    input: trimmed,
  });
  const row = res.data[0];
  return row?.embedding ?? [];
}

export async function retrieveKnowledgeChunks(params: {
  queryText: string;
  responseLocale: "fr" | "en";
}): Promise<{ chunks: RetrievedChunk[]; contextInsufficient: boolean }> {
  getDb();
  const maxDist = maxDistanceFromEnv();
  const topK = topKFromEnv();

  const embedding = await embedQueryText(params.queryText);
  if (embedding.length === 0) {
    return { chunks: [], contextInsufficient: true };
  }

  const sequelize = getSequelize();
  const vec = `[${embedding.join(",")}]`;

  let rows: Array<Record<string, unknown>>;
  try {
    const result = (await sequelize.query(
      `
    SELECT chunk_key AS "chunkKey",
           source_type AS "sourceType",
           source_id AS "sourceId",
           locale,
           text,
           (embedding <=> $1::vector) AS dist
    FROM knowledge_chunks
    WHERE locale = $2
    ORDER BY embedding <=> $1::vector
    LIMIT $3
    `,
      { bind: [vec, params.responseLocale, topK] },
    )) as [Array<Record<string, unknown>>, unknown];
    rows = result[0];
  } catch (err) {
    if (isUndefinedTableError(err)) {
      if (process.env.NODE_ENV === "development") {
        console.warn(
          "[chat] knowledge_chunks missing: run `npm run db:migrate` then `npm run embed:knowledge`.",
        );
      }
      return { chunks: [], contextInsufficient: true };
    }
    throw err;
  }

  const chunks: RetrievedChunk[] = [];
  for (const r of rows) {
    const dist = Number(r.dist);
    if (!Number.isFinite(dist) || dist > maxDist) continue;
    chunks.push({
      chunkKey: String(r.chunkKey),
      sourceType: String(r.sourceType),
      sourceId: String(r.sourceId),
      locale: String(r.locale),
      text: String(r.text),
      distance: dist,
    });
  }

  return {
    chunks,
    contextInsufficient: chunks.length === 0,
  };
}

export function formatContextBlock(chunks: RetrievedChunk[], responseLocale: "fr" | "en"): string {
  if (chunks.length === 0) {
    return responseLocale === "fr"
      ? "[NO_VERIFIED_CONTEXT] Aucun extrait vérifié. N'invente rien. Indique d'utiliser le formulaire Soumission ou Réservation sur le site, ou les coordonnées publiques affichées sur bluewave.ca."
      : "[NO_VERIFIED_CONTEXT] No verified excerpt. Do not invent facts. Point to the Quote or Booking form on the site, or public contact details on the website.";
  }
  return chunks
    .map((c, i) => `[#${i + 1} source=${c.sourceType} id=${c.sourceId}]\n${c.text}`)
    .join("\n\n---\n\n");
}
