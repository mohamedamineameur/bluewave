import { describe, expect, it } from "vitest";

import {
  collectPlaceholdersFromTemplate,
  extractPlaceholderKeys,
  previewTemplateText,
  templateTitle,
} from "./templatePresentation";

describe("templatePresentation", () => {
  it("extracts placeholder keys from template text", () => {
    expect(extractPlaceholderKeys("Hello {{publicRef}} and {{scheduledStart}}")).toEqual([
      "publicRef",
      "scheduledStart",
    ]);
    expect(extractPlaceholderKeys("no braces")).toEqual([]);
  });

  it("collects unique placeholders across subject and bodies", () => {
    expect(
      collectPlaceholdersFromTemplate({
        subjectFr: "{{publicRef}}",
        subjectEn: null,
        bodyFr: "{{publicRef}} {{scheduledStart}}",
        bodyEn: "{{scheduledStart}}",
      }),
    ).toEqual(["publicRef", "scheduledStart"]);
  });

  it("returns known title for booking_confirmation_email", () => {
    expect(templateTitle("booking_confirmation_email", "fr")).toContain("Confirmation");
    expect(templateTitle("booking_confirmation_email", "en")).toContain("Booking");
  });

  it("humanizes unknown keys", () => {
    expect(templateTitle("custom_future_key", "fr")).toBe("Custom future key");
    expect(templateTitle("custom_future_key", "en")).toBe("custom future key");
  });

  it("previewTemplateText substitutes sample values", () => {
    expect(previewTemplateText("Ref {{publicRef}} ok", "fr")).toContain("BW-2024-001");
    expect(previewTemplateText("{{publicRef}}", "en")).toBe("BW-2024-001");
    const withDate = previewTemplateText("Le {{scheduledStart}}", "fr");
    expect(withDate).toMatch(/2026/);
    expect(withDate).not.toContain("{{");
  });

  it("previewTemplateText leaves unknown keys bracketed", () => {
    expect(previewTemplateText("{{unknownKey}}", "fr")).toBe("[unknownKey]");
  });
});
