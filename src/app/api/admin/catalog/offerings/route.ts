import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { logAdminAction } from "@/server/audit/adminAudit";
import { ServiceOffering } from "@/server/db/models/ServiceOffering";

const CreateOfferingSchema = z.object({
  categoryId: z.uuid(),
  slug: z.string().min(2).max(80),
  titleFr: z.string().min(2).max(180),
  titleEn: z.string().min(2).max(180),
  descriptionFr: z.string().max(10000).nullable().optional(),
  descriptionEn: z.string().max(10000).nullable().optional(),
  baseDurationMin: z.number().int().min(15).max(1440),
  basePriceCents: z.number().int().min(0).max(100000000),
  currency: z.string().length(3).optional(),
  isActive: z.boolean().optional(),
});

export async function GET() {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const rows = await ServiceOffering.findAll({ order: [["createdAt", "ASC"]], limit: 500 });
  return NextResponse.json({
    items: rows.map((o) => ({
      id: o.id,
      categoryId: o.categoryId,
      slug: o.slug,
      titleFr: o.titleFr,
      titleEn: o.titleEn,
      descriptionFr: o.descriptionFr,
      descriptionEn: o.descriptionEn,
      baseDurationMin: o.baseDurationMin,
      basePriceCents: o.basePriceCents,
      currency: o.currency,
      isActive: o.isActive,
    })),
  });
}

export async function POST(request: Request) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const json = await request.json().catch(() => null);
  const parsed = CreateOfferingSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const created = await ServiceOffering.create({
    categoryId: parsed.data.categoryId,
    slug: parsed.data.slug,
    titleFr: parsed.data.titleFr,
    titleEn: parsed.data.titleEn,
    descriptionFr: parsed.data.descriptionFr ?? null,
    descriptionEn: parsed.data.descriptionEn ?? null,
    baseDurationMin: parsed.data.baseDurationMin,
    basePriceCents: parsed.data.basePriceCents,
    currency: (parsed.data.currency ?? "CAD").toUpperCase(),
    isActive: parsed.data.isActive ?? true,
  });

  await logAdminAction({
    actorUserId: authz.userId,
    action: "offering_created",
    entityType: "service_offering",
    entityId: created.id,
    payload: { slug: created.slug },
  });

  return NextResponse.json({ id: created.id }, { status: 201 });
}

