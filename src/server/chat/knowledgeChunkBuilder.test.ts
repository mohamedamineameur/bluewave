import { describe, expect, it } from "vitest";

import { MAX_CHUNK_CHARS, splitIntoChunks } from "./knowledgeChunkBuilder";

describe("splitIntoChunks", () => {
  it("returns single chunk for short text", () => {
    expect(splitIntoChunks("hello", 100)).toEqual(["hello"]);
  });

  it("splits long text without empty parts", () => {
    const part = "a".repeat(100);
    const text = `${part}\n\n${part}`;
    const chunks = splitIntoChunks(text, 120);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((c) => c.length > 0)).toBe(true);
  });

  it("respects approximate max length", () => {
    const chunks = splitIntoChunks("word ".repeat(500), MAX_CHUNK_CHARS);
    expect(chunks.every((c) => c.length <= MAX_CHUNK_CHARS + 50)).toBe(true);
  });
});
