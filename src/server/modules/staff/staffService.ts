import { Booking } from "@/server/db/models/Booking";
import { TechnicianAssignment } from "@/server/db/models/TechnicianAssignment";
import { UserRole } from "@/server/db/models/UserRole";
import { Role } from "@/server/db/models/Role";

export async function assignTechnician(bookingId: string, staffUserId: string) {
  const booking = await Booking.findByPk(bookingId);
  if (!booking) return { ok: false as const, error: "booking_not_found" as const };

  const staffRole = await Role.findOne({ where: { key: "staff" } });
  if (!staffRole) return { ok: false as const, error: "role_missing" as const };

  const hasRole = await UserRole.findOne({ where: { userId: staffUserId, roleId: staffRole.id } });
  if (!hasRole) return { ok: false as const, error: "not_staff" as const };

  await TechnicianAssignment.findOrCreate({
    where: { bookingId, staffUserId },
    defaults: { bookingId, staffUserId },
  });

  return { ok: true as const };
}

export async function listBookingsForStaff(staffUserId: string) {
  const assignments = await TechnicianAssignment.findAll({
    where: { staffUserId },
    order: [["assignedAt", "DESC"]],
    limit: 200,
  });

  const bookingIds = assignments.map((a) => a.bookingId);
  if (!bookingIds.length) return [];

  const bookings = await Booking.findAll({ where: { id: bookingIds }, limit: 200 });
  const byId = new Map(bookings.map((b) => [b.id, b]));

  return assignments
    .map((a) => {
      const b = byId.get(a.bookingId);
      if (!b) return null;
      return {
        bookingId: b.id,
        publicRef: b.publicRef,
        status: b.status,
        scheduledStart: b.scheduledStart,
        scheduledEnd: b.scheduledEnd,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
}

