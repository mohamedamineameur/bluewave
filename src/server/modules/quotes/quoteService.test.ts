import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/db/models/QuoteRequest", () => {
  return {
    QuoteRequest: {
      create: vi.fn(),
      findAll: vi.fn(),
    },
  };
});

import { QuoteRequest } from "@/server/db/models/QuoteRequest";
import { createQuoteRequest, listQuoteRequests } from "./quoteService";

describe("quoteService", () => {
  it("creates a quote request (happy path)", async () => {
    (QuoteRequest.create as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      id: "uuid",
      publicRef: "ABC123",
    });

    const created = await createQuoteRequest({
      name: "Jane Doe",
      email: "jane@example.com",
      phone: null,
      category: "handyman",
      description: "Mount a TV and fix a door hinge.",
      address: null,
      preferredDates: null,
      locale: "en",
    });

    expect(created).toEqual({ id: "uuid", publicRef: "ABC123" });
  });

  it("retries on unique constraint collisions (business edge case)", async () => {
    const uniqueErr = Object.assign(new Error("unique"), { name: "SequelizeUniqueConstraintError" });

    (QuoteRequest.create as unknown as ReturnType<typeof vi.fn>)
      .mockRejectedValueOnce(uniqueErr)
      .mockResolvedValueOnce({ id: "uuid2", publicRef: "DEF456" });

    const created = await createQuoteRequest({
      name: "Jean Dupont",
      email: "jean@example.com",
      phone: null,
      category: "pool",
      description: "Fermeture de piscine.",
      address: null,
      preferredDates: null,
      locale: "fr",
    });

    expect(created).toEqual({ id: "uuid2", publicRef: "DEF456" });
    expect(QuoteRequest.create).toHaveBeenCalledTimes(2);
  });

  it("lists quote requests (happy path)", async () => {
    (QuoteRequest.findAll as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
      {
        id: "1",
        publicRef: "A1",
        name: "X",
        email: "x@example.com",
        phone: null,
        category: "pool",
        status: "new",
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);

    const rows = await listQuoteRequests();
    expect(rows).toHaveLength(1);
    expect(rows[0]?.publicRef).toBe("A1");
  });
});

