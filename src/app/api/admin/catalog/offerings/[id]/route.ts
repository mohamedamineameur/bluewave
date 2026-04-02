import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { logAdminAction } from "@/server/audit/adminAudit";
import { ServiceOffering } from "@/server/db/models/ServiceOffering";

const UpdateOfferingSchema = z.object({
  titleFr: z.string().min(2).max(180).optional(),
  titleEn: z.string().min(2).max(180).optional(),
  descriptionFr: z.string().max(10000).nullable().optional(),
  descriptionEn: z.string().max(10000).nullable().optional(),
  baseDurationMin: z.number().int().min(15).max(1440).optional(),
  basePriceCents: z.number().int().min(0).max(100000000).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const json = await request.json().catch(() => null);
  const parsed = UpdateOfferingSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const { id } = await context.params;
  const offering = await ServiceOffering.findByPk(id);
  if (!offering) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  Object.assign(offering, parsed.data);
  await offering.save();

  await logAdminAction({
    actorUserId: authz.userId,
    action: "offering_updated",
    entityType: "service_offering",
    entityId: offering.id,
    payload: parsed.data as Record<string, unknown>,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const { id } = await context.params;
  const offering = await ServiceOffering.findByPk(id);
  if (!offering) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  await offering.destroy();
  await logAdminAction({
    actorUserId: authz.userId,
    action: "offering_deleted",
    entityType: "service_offering",
    entityId: id,
    payload: { slug: offering.slug },
  });

  return NextResponse.json({ ok: true });
}

