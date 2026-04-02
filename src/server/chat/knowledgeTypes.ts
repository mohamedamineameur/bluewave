export const KNOWLEDGE_SOURCE_TYPES = ["offering", "category", "cms_page", "site_info"] as const;

export type KnowledgeSourceType = (typeof KNOWLEDGE_SOURCE_TYPES)[number];

export type KnowledgeChunkRecord = {
  chunkKey: string;
  sourceType: KnowledgeSourceType;
  sourceId: string;
  locale: "fr" | "en";
  chunkIndex: number;
  text: string;
};
