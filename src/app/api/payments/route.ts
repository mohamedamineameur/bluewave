import { NextResponse } from "next/server";
import { Op } from "sequelize";

import { auth } from "@/server/auth/auth";
import { getDb } from "@/server/db";
import { Booking } from "@/server/db/models/Booking";
import { Payment } from "@/server/db/models/Payment";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  getDb();
  const bookings = await Booking.findAll({
    where: { userId: session.user.id },
    attributes: ["id", "publicRef"],
    limit: 500,
  });
  const bookingIds = bookings.map((booking) => booking.id);
  const refByBookingId = new Map(bookings.map((booking) => [booking.id, booking.publicRef]));

  if (!bookingIds.length) {
    return NextResponse.json({ items: [] });
  }

  const payments = await Payment.findAll({
    where: { bookingId: { [Op.in]: bookingIds } },
    order: [["createdAt", "DESC"]],
    limit: 500,
  });

  return NextResponse.json({
    items: payments.map((payment) => ({
      id: payment.id,
      bookingId: payment.bookingId,
      bookingRef: refByBookingId.get(payment.bookingId) ?? null,
      amountCents: payment.amountCents,
      currency: payment.currency,
      status: payment.status,
      createdAt: payment.createdAt.toISOString(),
    })),
  });
}

