import { describe, expect, it } from "vitest";

import { CreateQuoteRequestSchema } from "./quoteSchemas";

describe("CreateQuoteRequestSchema", () => {
  it("accepts valid payload (happy path)", () => {
    const parsed = CreateQuoteRequestSchema.safeParse({
      name: "Jean Dupont",
      email: "jean@example.com",
      phone: "819-555-0000",
      category: "pool",
      description: "Ouverture de piscine + inspection du système.",
      address: "Gatineau, QC",
      preferredDates: "Semaine prochaine",
      locale: "fr",
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects missing required fields (validation failure)", () => {
    const parsed = CreateQuoteRequestSchema.safeParse({
      email: "not-an-email",
      locale: "fr",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects oversized payloads (extreme case)", () => {
    const parsed = CreateQuoteRequestSchema.safeParse({
      name: "A".repeat(500),
      email: "x@example.com",
      category: "handyman",
      description: "B".repeat(5000),
      locale: "en",
    });

    expect(parsed.success).toBe(false);
  });
});

