import { getDb } from "@/server/db";
import { CmsPage } from "@/server/db/models/CmsPage";

import type { CmsBlock } from "./cmsBlocks";

export async function getPublishedCmsNavLinks(
  locale: string,
  limit = 20,
): Promise<Array<{ slug: string; title: string }>> {
  getDb();
  const rows = await CmsPage.findAll({
    where: { locale, published: true },
    attributes: ["slug", "title"],
    order: [["title", "ASC"]],
    limit,
  });
  return rows.map((r) => ({ slug: r.slug, title: r.title }));
}

export async function getPublishedCmsPage(slug: string, locale: string) {
  getDb();
  const page = await CmsPage.findOne({
    where: { slug, locale, published: true },
  });
  if (!page) return null;
  return {
    id: page.id,
    slug: page.slug,
    locale: page.locale,
    title: page.title,
    metaTitle: page.metaTitle,
    metaDescription: page.metaDescription,
    blocks: (page.blocks ?? []) as CmsBlock[],
  };
}
