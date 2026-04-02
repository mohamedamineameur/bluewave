import "./load-env";

import { embedAndStoreKnowledgeChunks } from "@/server/chat/embedKnowledgeChunks";

async function main() {
  try {
    const { count } = await embedAndStoreKnowledgeChunks();
    console.log(`Indexed ${count} knowledge chunks.`);
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  }
}

main();
