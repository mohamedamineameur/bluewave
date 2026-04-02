import { NextResponse } from "next/server";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { logAdminAction } from "@/server/audit/adminAudit";
import { AssignTechnicianSchema } from "@/server/modules/staff/staffSchemas";
import { assignTechnician } from "@/server/modules/staff/staffService";

export async function POST(request: Request) {
  const authz = await requireAdminApi(["admin", "staff"]);
  if (!authz.ok) return authz.response;

  const json = await request.json().catch(() => null);
  const parsed = AssignTechnicianSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const res = await assignTechnician(parsed.data.bookingId, parsed.data.staffUserId);
  if (!res.ok) return NextResponse.json(res, { status: 400 });
  await logAdminAction({
    actorUserId: authz.userId,
    action: "booking_staff_assigned",
    entityType: "booking",
    entityId: parsed.data.bookingId,
    payload: { staffUserId: parsed.data.staffUserId },
  });
  return NextResponse.json({ ok: true });
}

