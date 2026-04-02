import { NextResponse } from "next/server";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { Payment } from "@/server/db/models/Payment";

export async function GET() {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const items = await Payment.findAll({ order: [["createdAt", "DESC"]], limit: 500 });
  return NextResponse.json({
    items: items.map((payment) => ({
      id: payment.id,
      bookingId: payment.bookingId,
      provider: payment.provider,
      providerId: payment.providerId,
      amountCents: payment.amountCents,
      currency: payment.currency,
      status: payment.status,
      createdAt: payment.createdAt.toISOString(),
    })),
  });
}

