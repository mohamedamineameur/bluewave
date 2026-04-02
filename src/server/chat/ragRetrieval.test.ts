import { describe, expect, it } from "vitest";

import {
  formatContextBlock,
  isUndefinedTableError,
  type RetrievedChunk,
} from "./ragRetrieval";

describe("isUndefinedTableError", () => {
  it("detects Sequelize undefined_table via parent.code", () => {
    expect(isUndefinedTableError({ parent: { code: "42P01" } })).toBe(true);
  });

  it("detects via original.code", () => {
    expect(isUndefinedTableError({ original: { code: "42P01" } })).toBe(true);
  });

  it("returns false for other codes", () => {
    expect(isUndefinedTableError({ parent: { code: "42703" } })).toBe(false);
    expect(isUndefinedTableError(null)).toBe(false);
  });
});

describe("formatContextBlock", () => {
  it("marks missing context in French", () => {
    const s = formatContextBlock([], "fr");
    expect(s).toContain("NO_VERIFIED_CONTEXT");
    expect(s).toMatch(/invente|n'invente/i);
  });

  it("marks missing context in English", () => {
    const s = formatContextBlock([], "en");
    expect(s).toContain("NO_VERIFIED_CONTEXT");
    expect(s.toLowerCase()).toContain("do not invent");
  });

  it("formats chunks with source headers", () => {
    const chunks: RetrievedChunk[] = [
      {
        chunkKey: "k1",
        sourceType: "offering",
        sourceId: "uuid-1",
        locale: "fr",
        text: "Service test",
        distance: 0.1,
      },
    ];
    const s = formatContextBlock(chunks, "fr");
    expect(s).toContain("[#1 source=offering id=uuid-1]");
    expect(s).toContain("Service test");
  });
});
