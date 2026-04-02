import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { logAdminAction } from "@/server/audit/adminAudit";
import { CmsBlocksSchema } from "@/server/cms/cmsBlocks";
import { CmsPage } from "@/server/db/models/CmsPage";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const CreateBodySchema = z.object({
  slug: z.string().min(1).max(120).regex(slugRegex),
  locale: z.enum(["fr", "en"]),
  title: z.string().min(1).max(200),
  metaTitle: z.string().max(200).optional(),
  metaDescription: z.string().max(500).optional(),
  published: z.boolean().optional(),
  blocks: CmsBlocksSchema.optional(),
});

export async function GET() {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const rows = await CmsPage.findAll({ order: [["updatedAt", "DESC"]], limit: 500 });
  return NextResponse.json({
    pages: rows.map((p) => ({
      id: p.id,
      slug: p.slug,
      locale: p.locale,
      title: p.title,
      metaTitle: p.metaTitle,
      metaDescription: p.metaDescription,
      published: p.published,
      publishedAt: p.publishedAt?.toISOString() ?? null,
      updatedAt: p.updatedAt?.toISOString() ?? null,
    })),
  });
}

export async function POST(request: Request) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const json = await request.json().catch(() => null);
  const parsed = CreateBodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const existing = await CmsPage.findOne({
    where: { slug: parsed.data.slug, locale: parsed.data.locale },
  });
  if (existing) {
    return NextResponse.json({ error: "slug_locale_taken" }, { status: 409 });
  }

  const published = parsed.data.published ?? false;
  const blocks = parsed.data.blocks ?? [];
  const page = await CmsPage.create({
    slug: parsed.data.slug,
    locale: parsed.data.locale,
    title: parsed.data.title,
    metaTitle: parsed.data.metaTitle ?? null,
    metaDescription: parsed.data.metaDescription ?? null,
    published,
    publishedAt: published ? new Date() : null,
    blocks,
  });

  await logAdminAction({
    actorUserId: authz.userId,
    action: "cms_page_created",
    entityType: "cms_page",
    entityId: page.id,
    payload: { slug: page.slug, locale: page.locale },
  });

  return NextResponse.json({ id: page.id });
}
