import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { logAdminAction } from "@/server/audit/adminAudit";
import { CmsBlocksSchema } from "@/server/cms/cmsBlocks";
import { CmsPage } from "@/server/db/models/CmsPage";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const PatchBodySchema = z.object({
  slug: z.string().min(1).max(120).regex(slugRegex).optional(),
  locale: z.enum(["fr", "en"]).optional(),
  title: z.string().min(1).max(200).optional(),
  metaTitle: z.string().max(200).nullable().optional(),
  metaDescription: z.string().max(500).nullable().optional(),
  published: z.boolean().optional(),
  blocks: CmsBlocksSchema.optional(),
});

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const { id } = await params;
  const page = await CmsPage.findByPk(id);
  if (!page) return NextResponse.json({ error: "not_found" }, { status: 404 });

  return NextResponse.json({
    id: page.id,
    slug: page.slug,
    locale: page.locale,
    title: page.title,
    metaTitle: page.metaTitle,
    metaDescription: page.metaDescription,
    published: page.published,
    publishedAt: page.publishedAt?.toISOString() ?? null,
    blocks: page.blocks ?? [],
    updatedAt: page.updatedAt?.toISOString() ?? null,
  });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const { id } = await params;
  const page = await CmsPage.findByPk(id);
  if (!page) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const json = await request.json().catch(() => null);
  const parsed = PatchBodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const nextSlug = parsed.data.slug ?? page.slug;
  const nextLocale = parsed.data.locale ?? page.locale;
  if (nextSlug !== page.slug || nextLocale !== page.locale) {
    const clash = await CmsPage.findOne({
      where: { slug: nextSlug, locale: nextLocale },
    });
    if (clash && clash.id !== page.id) {
      return NextResponse.json({ error: "slug_locale_taken" }, { status: 409 });
    }
  }

  if (parsed.data.slug !== undefined) page.slug = parsed.data.slug;
  if (parsed.data.locale !== undefined) page.locale = parsed.data.locale;
  if (parsed.data.title !== undefined) page.title = parsed.data.title;
  if (parsed.data.metaTitle !== undefined) page.metaTitle = parsed.data.metaTitle;
  if (parsed.data.metaDescription !== undefined) page.metaDescription = parsed.data.metaDescription;
  if (parsed.data.blocks !== undefined) page.blocks = parsed.data.blocks;

  if (parsed.data.published !== undefined) {
    const was = page.published;
    page.published = parsed.data.published;
    if (parsed.data.published && !was) {
      page.publishedAt = new Date();
    }
    if (!parsed.data.published) {
      page.publishedAt = null;
    }
  }

  await page.save();

  await logAdminAction({
    actorUserId: authz.userId,
    action: "cms_page_updated",
    entityType: "cms_page",
    entityId: page.id,
    payload: { slug: page.slug, locale: page.locale },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const { id } = await params;
  const page = await CmsPage.findByPk(id);
  if (!page) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const snapshot = { slug: page.slug, locale: page.locale };
  await page.destroy();

  await logAdminAction({
    actorUserId: authz.userId,
    action: "cms_page_deleted",
    entityType: "cms_page",
    entityId: id,
    payload: snapshot,
  });

  return NextResponse.json({ ok: true });
}
