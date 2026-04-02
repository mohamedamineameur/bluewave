import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { logAdminAction } from "@/server/audit/adminAudit";
import { QuoteRequest } from "@/server/db/models/QuoteRequest";

const UpdateQuoteSchema = z.object({
  status: z.enum(["new", "in_review", "answered", "closed"]).optional(),
  assignedStaffUserId: z.uuid().nullable().optional(),
  internalNotes: z.string().max(5000).nullable().optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const authz = await requireAdminApi(["admin", "staff"]);
  if (!authz.ok) return authz.response;

  const json = await request.json().catch(() => null);
  const parsed = UpdateQuoteSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const { id } = await context.params;
  const quote = await QuoteRequest.findByPk(id);
  if (!quote) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  if (parsed.data.status !== undefined) quote.status = parsed.data.status;
  if (parsed.data.assignedStaffUserId !== undefined) {
    quote.assignedStaffUserId = parsed.data.assignedStaffUserId;
  }
  if (parsed.data.internalNotes !== undefined) {
    quote.internalNotes = parsed.data.internalNotes;
  }
  await quote.save();

  await logAdminAction({
    actorUserId: authz.userId,
    action: "quote_updated",
    entityType: "quote_request",
    entityId: quote.id,
    payload: parsed.data as Record<string, unknown>,
  });

  return NextResponse.json({ ok: true });
}

