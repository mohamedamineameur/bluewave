import { describe, expect, it } from "vitest";

import { CreateBookingSchema, ParsedDateTimeString, PostalCodeOrPlaceholder } from "./bookingSchemas";

describe("ParsedDateTimeString", () => {
  it("accepts ISO without Z and normalizes to ISO string", () => {
    const r = ParsedDateTimeString.safeParse("2026-03-30T15:00:00");
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data).toMatch(/^2026-03-30/);
      expect(() => new Date(r.data).toISOString()).not.toThrow();
    }
  });

  it("rejects unparseable strings", () => {
    const r = ParsedDateTimeString.safeParse("pas une date");
    expect(r.success).toBe(false);
  });
});

describe("PostalCodeOrPlaceholder", () => {
  it("maps empty to placeholder", () => {
    const r = PostalCodeOrPlaceholder.safeParse("");
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).toBe("Non fourni");
  });

  it("maps undefined to placeholder", () => {
    const r = PostalCodeOrPlaceholder.safeParse(undefined);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).toBe("Non fourni");
  });

  it("keeps valid postal", () => {
    const r = PostalCodeOrPlaceholder.safeParse("K1A 0A6");
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).toBe("K1A 0A6");
  });
});

describe("CreateBookingSchema", () => {
  const base = {
    serviceOfferingId: "00000000-0000-4000-8000-000000000001",
    scheduledStart: "2026-06-01T14:00:00",
    address: {
      line1: "30 rue des Champs",
      city: "Ottawa",
      region: "ON",
      country: "CA",
    },
    guest: { email: "a@example.com", locale: "fr" },
  };

  it("accepts booking without postalCode", () => {
    const r = CreateBookingSchema.safeParse(base);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.address.postalCode).toBe("Non fourni");
      expect(r.data.scheduledStart).toContain("2026-06-01");
    }
  });

  it("accepts booking with postalCode", () => {
    const r = CreateBookingSchema.safeParse({
      ...base,
      address: { ...base.address, postalCode: "K1A 0B1" },
    });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.address.postalCode).toBe("K1A 0B1");
  });
});
