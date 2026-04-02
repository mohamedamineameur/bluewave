import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { logAdminAction } from "@/server/audit/adminAudit";
import { FooterColumn } from "@/server/db/models/FooterColumn";
import { FooterLink } from "@/server/db/models/FooterLink";

const FooterPayloadSchema = z.object({
  columns: z
    .array(
      z.object({
        id: z.uuid().nullable().optional(),
        slug: z.string().min(2).max(64),
        titleFr: z.string().min(1).max(120),
        titleEn: z.string().min(1).max(120),
        position: z.number().int().min(0).max(1000),
        isActive: z.boolean(),
      }),
    )
    .max(20),
  links: z
    .array(
      z.object({
        id: z.uuid().nullable().optional(),
        footerColumnId: z.string().min(1).max(120),
        labelFr: z.string().min(1).max(120),
        labelEn: z.string().min(1).max(120),
        href: z.string().min(1).max(500),
        position: z.number().int().min(0).max(1000),
        isExternal: z.boolean(),
        isActive: z.boolean(),
      }),
    )
    .max(200),
});

export async function GET() {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const columns = await FooterColumn.findAll({ order: [["position", "ASC"]] });
  const links = await FooterLink.findAll({ order: [["position", "ASC"]] });
  return NextResponse.json({
    columns: columns.map((c) => ({
      id: c.id,
      slug: c.slug,
      titleFr: c.titleFr,
      titleEn: c.titleEn,
      position: c.position,
      isActive: c.isActive,
    })),
    links: links.map((l) => ({
      id: l.id,
      footerColumnId: l.footerColumnId,
      labelFr: l.labelFr,
      labelEn: l.labelEn,
      href: l.href,
      position: l.position,
      isExternal: l.isExternal,
      isActive: l.isActive,
    })),
  });
}

export async function PUT(request: Request) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const json = await request.json().catch(() => null);
  const parsed = FooterPayloadSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  await FooterColumn.destroy({ where: {} });
  await FooterLink.destroy({ where: {} });

  for (const column of parsed.data.columns) {
    await FooterColumn.create({
      slug: column.slug,
      titleFr: column.titleFr,
      titleEn: column.titleEn,
      position: column.position,
      isActive: column.isActive,
    });
  }

  const createdColumns = await FooterColumn.findAll({ order: [["position", "ASC"]] });
  const bySlug = new Map(createdColumns.map((column) => [column.slug, column.id]));
  const sourceById = new Map(parsed.data.columns.map((column) => [column.id ?? column.slug, column.slug]));

  for (const link of parsed.data.links) {
    const sourceSlug = sourceById.get(link.footerColumnId) ?? null;
    if (!sourceSlug) continue;
    const mappedId = bySlug.get(sourceSlug);
    if (!mappedId) continue;
    await FooterLink.create({
      footerColumnId: mappedId,
      labelFr: link.labelFr,
      labelEn: link.labelEn,
      href: link.href,
      position: link.position,
      isExternal: link.isExternal,
      isActive: link.isActive,
    });
  }

  await logAdminAction({
    actorUserId: authz.userId,
    action: "footer_content_replaced",
    entityType: "footer",
    payload: { columnsCount: parsed.data.columns.length, linksCount: parsed.data.links.length },
  });

  return NextResponse.json({ ok: true });
}

