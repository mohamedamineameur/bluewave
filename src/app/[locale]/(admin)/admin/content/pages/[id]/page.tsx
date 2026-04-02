import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { requireRole } from "@/server/auth/guards";
import type { CmsBlock } from "@/server/cms/cmsBlocks";
import { getDb } from "@/server/db";
import { CmsPage } from "@/server/db/models/CmsPage";
import { Container } from "@/ui/components/Container";

import { CmsPageEditor } from "../CmsPageEditor";

export default async function AdminCmsPageEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const locale = await getLocale();
  await requireRole(locale, ["admin"]);
  getDb();
  const page = await CmsPage.findByPk(id);
  if (!page) notFound();

  const initial = {
    id: page.id,
    slug: page.slug,
    locale: page.locale,
    title: page.title,
    metaTitle: page.metaTitle,
    metaDescription: page.metaDescription,
    published: page.published,
    blocks: (page.blocks ?? []) as CmsBlock[],
  };

  const heading = locale === "en" ? "Edit page" : "Modifier la page";

  return (
    <Container className="py-8 sm:py-10">
      <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{heading}</h1>
      <CmsPageEditor locale={locale as "fr" | "en"} initial={initial} />
    </Container>
  );
}
