import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/db/models/StripeWebhookEvent", () => ({
  StripeWebhookEvent: { findOne: vi.fn(), create: vi.fn() },
}));
vi.mock("@/server/db/models/Payment", () => ({ Payment: { update: vi.fn(), create: vi.fn() } }));
vi.mock("@/server/db/models/BookingEvent", () => ({ BookingEvent: { create: vi.fn() } }));
vi.mock("@/server/db/models/Booking", () => ({ Booking: { findOne: vi.fn() } }));
vi.mock("@/server/db/models/ServiceOffering", () => ({ ServiceOffering: { findByPk: vi.fn() } }));
vi.mock("./stripeClient", () => ({ getStripe: vi.fn() }));

import { StripeWebhookEvent } from "@/server/db/models/StripeWebhookEvent";
import { Payment } from "@/server/db/models/Payment";
import { BookingEvent } from "@/server/db/models/BookingEvent";

import { processStripeWebhookEvent } from "./stripeService";

describe("stripeService", () => {
  it("dedupes already processed events (idempotency)", async () => {
    (StripeWebhookEvent.findOne as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      processedAt: new Date(),
    });
    const res = await processStripeWebhookEvent({ eventId: "evt_1", type: "x", payload: {} });
    expect(res).toEqual({ ok: true, deduped: true });
  });

  it("processes checkout.session.completed (happy path)", async () => {
    (StripeWebhookEvent.findOne as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
    const save = vi.fn();
    const createdRow = { processedAt: null as Date | null, save };
    (StripeWebhookEvent.create as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce(createdRow);

    const payload = {
      data: { object: { id: "cs_test", metadata: { bookingId: "b1" } } },
    };

    const res = await processStripeWebhookEvent({
      eventId: "evt_2",
      type: "checkout.session.completed",
      payload,
    });

    expect(res.ok).toBe(true);
    expect(Payment.update).toHaveBeenCalled();
    expect(BookingEvent.create).toHaveBeenCalled();
    expect(save).toHaveBeenCalled();
  });
});

