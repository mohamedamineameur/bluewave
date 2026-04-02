import { describe, expect, it } from "vitest";

import { CmsBlockSchema, CmsBlocksSchema } from "./cmsBlocks";

describe("cmsBlocks", () => {
  it("accepts a valid hero block", () => {
    const parsed = CmsBlockSchema.safeParse({
      type: "hero",
      titleFr: "Bonjour",
      titleEn: "Hello",
      subtitleFr: "Sous-titre",
      subtitleEn: "Subtitle",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects hero with empty title", () => {
    const parsed = CmsBlockSchema.safeParse({
      type: "hero",
      titleFr: "",
      titleEn: "Hello",
    });
    expect(parsed.success).toBe(false);
  });

  it("accepts mixed block list within limit", () => {
    const blocks = [
      { type: "hero" as const, titleFr: "A", titleEn: "A" },
      { type: "paragraph" as const, textFr: "p", textEn: "p" },
      { type: "heading" as const, level: 2 as const, textFr: "H", textEn: "H" },
      { type: "cta" as const, labelFr: "x", labelEn: "x", href: "/fr/foo" },
    ];
    const parsed = CmsBlocksSchema.safeParse(blocks);
    expect(parsed.success).toBe(true);
  });

  it("rejects unknown block type", () => {
    const parsed = CmsBlockSchema.safeParse({ type: "unknown", foo: 1 });
    expect(parsed.success).toBe(false);
  });
});
