import { createHash } from "crypto";

import { getDb } from "@/server/db";
import { getSequelize } from "@/server/db/sequelize";

import { buildKnowledgeChunkRecords } from "./knowledgeChunkBuilder";
import { embeddingModel, getOpenAI } from "./openaiClient";

export async function embedAndStoreKnowledgeChunks(): Promise<{ count: number }> {
  getDb();
  const openai = getOpenAI();
  const model = embeddingModel();
  const records = await buildKnowledgeChunkRecords();
  const sequelize = getSequelize();

  await sequelize.query(`DELETE FROM knowledge_chunks`);

  const batchSize = 16;
  for (let i = 0; i < records.length; i += batchSize) {
    const batch = records.slice(i, i + batchSize);
    const res = await openai.embeddings.create({
      model,
      input: batch.map((r) => r.text),
    });
    for (let j = 0; j < batch.length; j++) {
      const r = batch[j]!;
      const row = res.data[j];
      if (!row) continue;
      const vec = `[${row.embedding.join(",")}]`;
      const hash = createHash("sha256").update(r.text).digest("hex");
      await sequelize.query(
        `INSERT INTO knowledge_chunks (id, chunk_key, source_type, source_id, locale, chunk_index, text, embedding, content_hash, "createdAt", "updatedAt")
         VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7::vector, $8, now(), now())`,
        {
          bind: [r.chunkKey, r.sourceType, r.sourceId, r.locale, r.chunkIndex, r.text, vec, hash],
        },
      );
    }
  }

  return { count: records.length };
}
