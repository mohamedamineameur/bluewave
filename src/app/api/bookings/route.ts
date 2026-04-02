import { NextResponse } from "next/server";

import { auth } from "@/server/auth/auth";
import { getDb } from "@/server/db";
import { CreateBookingSchema } from "@/server/modules/bookings/bookingSchemas";
import { resolveUserIdForBooking } from "@/server/modules/bookings/guestBookingUser";
import { createBooking, listBookingsForUser } from "@/server/modules/bookings/bookingService";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  getDb();
  const rows = await listBookingsForUser(session.user.id);
  return NextResponse.json({ items: rows });
}

export async function POST(request: Request) {
  getDb();

  const session = await auth();
  const json = await request.json().catch(() => null);
  const parsed = CreateBookingSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { guest, ...bookingInput } = parsed.data;

  const resolved = await resolveUserIdForBooking(session?.user?.id, guest);
  if (!resolved.ok) {
    return NextResponse.json({ error: resolved.error }, { status: 400 });
  }

  const created = await createBooking(resolved.userId, bookingInput);
  if (!created.ok) {
    return NextResponse.json(created, { status: 400 });
  }

  return NextResponse.json(created, { status: 201 });
}

