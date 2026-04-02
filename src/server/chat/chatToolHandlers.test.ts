import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/server/db", () => ({
  getDb: vi.fn(),
}));

vi.mock("@/server/modules/quotes/quoteService", () => ({
  createQuoteRequest: vi.fn(),
}));

vi.mock("@/server/modules/bookings/bookingService", () => ({
  createBooking: vi.fn(),
}));

vi.mock("@/server/modules/bookings/guestBookingUser", () => ({
  resolveUserIdForBooking: vi.fn(),
}));

vi.mock("@/server/db/models/ServiceOffering", () => ({
  ServiceOffering: { findOne: vi.fn() },
}));

import { ServiceOffering } from "@/server/db/models/ServiceOffering";
import { createBooking } from "@/server/modules/bookings/bookingService";
import { resolveUserIdForBooking } from "@/server/modules/bookings/guestBookingUser";
import { createQuoteRequest } from "@/server/modules/quotes/quoteService";

import { dispatchToolCall, handleSubmitQuote } from "./chatToolHandlers";

describe("handleSubmitQuote", () => {
  beforeEach(() => {
    vi.mocked(createQuoteRequest).mockReset();
  });

  it("rejects invalid payload", async () => {
    const out = await handleSubmitQuote({ email: "bad" }, { sessionUserId: undefined, pageLocale: "fr" });
    expect(out.ok).toBe(false);
    if (!out.ok) expect(out.error).toBe("validation_failed");
  });

  it("creates quote on valid payload", async () => {
    vi.mocked(createQuoteRequest).mockResolvedValueOnce({ id: "qid", publicRef: "BW-TEST" });
    const out = await handleSubmitQuote(
      {
        name: "Test User",
        email: "t@example.com",
        category: "pool",
        description: "Need opening for above ground pool",
        locale: "fr",
      },
      { sessionUserId: undefined, pageLocale: "fr" },
    );
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.summary.publicRef).toBe("BW-TEST");
    }
  });
});

describe("dispatchToolCall", () => {
  it("returns unknown_tool for unsupported name", async () => {
    const out = await dispatchToolCall({ name: "hack_db", arguments: "{}" }, {
      sessionUserId: undefined,
      pageLocale: "fr",
    });
    expect(out.ok).toBe(false);
    if (!out.ok) expect(out.error).toBe("unknown_tool");
  });

  it("rejects invalid JSON arguments", async () => {
    const out = await dispatchToolCall({ name: "submit_quote", arguments: "not-json" }, {
      sessionUserId: undefined,
      pageLocale: "fr",
    });
    expect(out.ok).toBe(false);
    if (!out.ok) expect(out.error).toBe("invalid_json_arguments");
  });
});

describe("handleCreateBooking via dispatchToolCall", () => {
  beforeEach(() => {
    vi.mocked(ServiceOffering.findOne).mockReset();
    vi.mocked(resolveUserIdForBooking).mockReset();
    vi.mocked(createBooking).mockReset();
  });

  it("fails when offering inactive", async () => {
    vi.mocked(ServiceOffering.findOne).mockResolvedValueOnce(null);
    const out = await dispatchToolCall(
      {
        name: "create_booking",
        arguments: JSON.stringify({
          serviceOfferingId: "00000000-0000-4000-8000-000000000001",
          scheduledStart: new Date("2030-06-01T14:00:00.000Z").toISOString(),
          address: {
            line1: "1 Main",
            city: "Gatineau",
            region: "QC",
            postalCode: "J8X1A1",
          },
          guest: { email: "g@example.com" },
        }),
      },
      { sessionUserId: undefined, pageLocale: "fr" },
    );
    expect(out.ok).toBe(false);
    if (!out.ok) expect(out.error).toBe("offering_not_found_or_inactive");
  });

  it("succeeds when offering exists and createBooking ok", async () => {
    vi.mocked(ServiceOffering.findOne).mockResolvedValueOnce({ id: "oid" } as never);
    vi.mocked(resolveUserIdForBooking).mockResolvedValueOnce({ ok: true, userId: "uid" });
    vi.mocked(createBooking).mockResolvedValueOnce({
      ok: true,
      bookingId: "bid",
      publicRef: "BR-1",
    });

    const out = await dispatchToolCall(
      {
        name: "create_booking",
        arguments: JSON.stringify({
          serviceOfferingId: "00000000-0000-4000-8000-000000000002",
          scheduledStart: new Date("2030-06-01T14:00:00.000Z").toISOString(),
          address: {
            line1: "1 Main St",
            city: "Gatineau",
            region: "QC",
            postalCode: "J8X1A1",
          },
          guest: { email: "guest@example.com", locale: "fr" },
        }),
      },
      { sessionUserId: undefined, pageLocale: "fr" },
    );
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.summary.publicRef).toBe("BR-1");
    }
  });
});
