import type { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`CREATE EXTENSION IF NOT EXISTS vector`);
  await queryInterface.sequelize.query(`
    CREATE TABLE knowledge_chunks (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      chunk_key VARCHAR(220) NOT NULL UNIQUE,
      source_type VARCHAR(32) NOT NULL,
      source_id VARCHAR(80) NOT NULL,
      locale VARCHAR(5) NOT NULL,
      chunk_index INTEGER NOT NULL DEFAULT 0,
      text TEXT NOT NULL,
      embedding vector(1536) NOT NULL,
      content_hash VARCHAR(64) NOT NULL,
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
      "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await queryInterface.sequelize.query(
    `CREATE INDEX knowledge_chunks_source_lookup ON knowledge_chunks (source_type, source_id)`,
  );
  await queryInterface.sequelize.query(`
    CREATE INDEX knowledge_chunks_embedding_idx
    ON knowledge_chunks USING hnsw (embedding vector_cosine_ops)
  `);
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query(`DROP TABLE IF EXISTS knowledge_chunks`);
}
