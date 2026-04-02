import { NextResponse } from "next/server";

import { auth } from "@/server/auth/auth";
import { getDb } from "@/server/db";
import { createCheckoutSession } from "@/server/stripe/stripeService";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const json = (await request.json().catch(() => null)) as null | { bookingId?: string };
  if (!json?.bookingId) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  getDb();
  const res = await createCheckoutSession({ bookingId: json.bookingId, userId: session.user.id });
  if (!res.ok) return NextResponse.json(res, { status: 400 });
  return NextResponse.json(res, { status: 201 });
}

