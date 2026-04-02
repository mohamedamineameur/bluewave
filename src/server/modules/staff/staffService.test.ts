import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/db/models/Booking", () => ({ Booking: { findByPk: vi.fn(), findAll: vi.fn() } }));
vi.mock("@/server/db/models/TechnicianAssignment", () => ({
  TechnicianAssignment: { findOrCreate: vi.fn(), findAll: vi.fn() },
}));
vi.mock("@/server/db/models/UserRole", () => ({ UserRole: { findOne: vi.fn() } }));
vi.mock("@/server/db/models/Role", () => ({ Role: { findOne: vi.fn() } }));

import { Booking } from "@/server/db/models/Booking";
import { TechnicianAssignment } from "@/server/db/models/TechnicianAssignment";
import { UserRole } from "@/server/db/models/UserRole";
import { Role } from "@/server/db/models/Role";

import { assignTechnician, listBookingsForStaff } from "./staffService";

describe("staffService", () => {
  it("rejects assigning when booking missing (error scenario)", async () => {
    (Booking.findByPk as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
    const res = await assignTechnician("b1", "u1");
    expect(res).toEqual({ ok: false, error: "booking_not_found" });
  });

  it("rejects non-staff users (security scenario)", async () => {
    (Booking.findByPk as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ id: "b1" });
    (Role.findOne as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ id: "roleStaff" });
    (UserRole.findOne as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
    const res = await assignTechnician("b1", "u1");
    expect(res).toEqual({ ok: false, error: "not_staff" });
  });

  it("lists assigned bookings (happy path)", async () => {
    (TechnicianAssignment.findAll as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
      { bookingId: "b1" },
    ]);
    (Booking.findAll as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
      {
        id: "b1",
        publicRef: "R1",
        status: "confirmed",
        scheduledStart: new Date("2026-01-01T10:00:00.000Z"),
        scheduledEnd: new Date("2026-01-01T12:00:00.000Z"),
      },
    ]);

    const rows = await listBookingsForStaff("u1");
    expect(rows).toHaveLength(1);
    expect(rows[0]?.publicRef).toBe("R1");
  });
});

