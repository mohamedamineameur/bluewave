import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/db/models/Address", () => ({ Address: { create: vi.fn() } }));
vi.mock("@/server/db/models/Booking", () => ({ Booking: { create: vi.fn(), findAll: vi.fn(), findOne: vi.fn() } }));
vi.mock("@/server/db/models/BookingEvent", () => ({ BookingEvent: { create: vi.fn() } }));
vi.mock("@/server/db/models/ServiceOffering", () => ({
  ServiceOffering: { findOne: vi.fn(), findByPk: vi.fn() },
}));
vi.mock("@/server/db/models/User", () => ({ User: { findByPk: vi.fn() } }));
vi.mock("@/server/notifications/notificationService", () => ({ enqueueNotificationJob: vi.fn() }));

import { Address } from "@/server/db/models/Address";
import { Booking } from "@/server/db/models/Booking";
import { BookingEvent } from "@/server/db/models/BookingEvent";
import { ServiceOffering } from "@/server/db/models/ServiceOffering";
import { User } from "@/server/db/models/User";

import { createBooking, listBookingsForUser, updateBooking } from "./bookingService";

describe("bookingService", () => {
  it("creates a booking (happy path)", async () => {
    (ServiceOffering.findOne as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      id: "off1",
      baseDurationMin: 120,
      currency: "CAD",
      basePriceCents: 100,
    });
    (User.findByPk as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      id: "user1",
      email: "user@example.com",
      phone: null,
      locale: "fr",
    });
    (Address.create as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ id: "addr1" });
    (Booking.create as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      id: "b1",
      publicRef: "REF",
      scheduledStart: new Date("2026-01-01T10:00:00.000Z"),
    });
    (BookingEvent.create as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({});

    const res = await createBooking("user1", {
      serviceOfferingId: "off1",
      scheduledStart: "2026-01-01T10:00:00.000Z",
      notesClient: null,
      address: {
        label: null,
        line1: "123 Main",
        line2: null,
        city: "Gatineau",
        region: "QC",
        postalCode: "J8X 0A1",
        country: "CA",
      },
    });

    expect(res.ok).toBe(true);
  });

  it("rejects missing offering (validation/business failure)", async () => {
    (ServiceOffering.findOne as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
    const res = await createBooking("user1", {
      serviceOfferingId: "missing",
      scheduledStart: "2026-01-01T10:00:00.000Z",
      notesClient: null,
      address: {
        label: null,
        line1: "123 Main",
        line2: null,
        city: "Gatineau",
        region: "QC",
        postalCode: "J8X 0A1",
        country: "CA",
      },
    });
    expect(res).toEqual({ ok: false, error: "offering_not_found" });
  });

  it("lists bookings for user (happy path)", async () => {
    (Booking.findAll as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
      {
        id: "b1",
        publicRef: "R1",
        scheduledStart: new Date("2026-01-01T10:00:00.000Z"),
        scheduledEnd: new Date("2026-01-01T12:00:00.000Z"),
        status: "requested",
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);
    const rows = await listBookingsForUser("user1");
    expect(rows).toHaveLength(1);
    expect(rows[0]?.publicRef).toBe("R1");
  });

  it("prevents updates on completed booking (invalid transition)", async () => {
    (Booking.findOne as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      id: "b1",
      status: "completed",
    });
    const res = await updateBooking("user1", "b1", { action: "cancel" });
    expect(res).toEqual({ ok: false, error: "invalid_state" });
  });
});

