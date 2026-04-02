import { NextResponse } from "next/server";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { logAdminAction } from "@/server/audit/adminAudit";
import { Payment } from "@/server/db/models/Payment";

export async function POST(_: Request, context: { params: Promise<{ id: string }> }) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const { id } = await context.params;
  const payment = await Payment.findByPk(id);
  if (!payment) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  payment.status = "refunded";
  await payment.save();

  await logAdminAction({
    actorUserId: authz.userId,
    action: "payment_marked_refunded",
    entityType: "payment",
    entityId: payment.id,
    payload: { providerId: payment.providerId },
  });

  return NextResponse.json({ ok: true });
}

