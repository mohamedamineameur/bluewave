import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { logAdminAction } from "@/server/audit/adminAudit";
import { Booking, type BookingStatus } from "@/server/db/models/Booking";
import { BookingEvent } from "@/server/db/models/BookingEvent";

const UpdateBookingStatusSchema = z.object({
  status: z.enum(["requested", "confirmed", "in_progress", "completed", "cancelled", "no_show"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const authz = await requireAdminApi(["admin", "staff"]);
  if (!authz.ok) return authz.response;

  const json = await request.json().catch(() => null);
  const parsed = UpdateBookingStatusSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const { id } = await context.params;
  const booking = await Booking.findByPk(id);
  if (!booking) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const previousStatus = booking.status;
  const nextStatus = parsed.data.status as BookingStatus;
  if (previousStatus === nextStatus) {
    return NextResponse.json({ ok: true, unchanged: true });
  }

  booking.status = nextStatus;
  await booking.save();

  await BookingEvent.create({
    bookingId: booking.id,
    type: "status_changed",
    payload: {
      from: previousStatus,
      to: nextStatus,
    },
    actorUserId: authz.userId,
  });

  await logAdminAction({
    actorUserId: authz.userId,
    action: "booking_status_updated",
    entityType: "booking",
    entityId: booking.id,
    payload: { from: previousStatus, to: nextStatus },
  });

  return NextResponse.json({ ok: true, status: booking.status });
}

