import { describe, expect, it } from "vitest";

import { detectResponseLocale } from "./detectResponseLocale";

describe("detectResponseLocale", () => {
  it("defaults to page locale for very short input", () => {
    expect(detectResponseLocale("ok", "fr")).toBe("fr");
    expect(detectResponseLocale("ok", "en")).toBe("en");
  });

  it("detects French", () => {
    expect(
      detectResponseLocale("Bonjour, je voudrais un devis pour ma piscine à Gatineau.", "en"),
    ).toBe("fr");
  });

  it("detects English", () => {
    expect(
      detectResponseLocale("Hello, I would like a quote for pool maintenance in Ottawa.", "fr"),
    ).toBe("en");
  });
});
