import { NextResponse } from "next/server";

import { auth } from "@/server/auth/auth";
import { getDb } from "@/server/db";
import { UpdateBookingSchema } from "@/server/modules/bookings/bookingSchemas";
import { updateBooking } from "@/server/modules/bookings/bookingService";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  getDb();

  const json = await request.json().catch(() => null);
  const parsed = UpdateBookingSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const result = await updateBooking(session.user.id, id, parsed.data);
  if (!result.ok) {
    return NextResponse.json(result, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

