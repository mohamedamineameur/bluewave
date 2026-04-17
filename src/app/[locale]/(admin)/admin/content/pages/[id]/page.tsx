import { getLocale } from "next-intl/server";
import Link from "next/link";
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

  const isFr = locale === "fr";
  const heading = isFr ? `Modifier : ${page.title}` : `Edit: ${page.title}`;

  return (
    <Container className="py-8 sm:py-10">
      <Link
        href={`/${locale}/admin/content/pages`}
        className="inline-flex text-sm font-medium text-foreground/80 underline-offset-4 hover:text-foreground hover:underline"
      >
        {isFr ? "← Toutes les pages supplémentaires" : "← All extra pages"}
      </Link>
      <h1 className="mt-6 text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{heading}</h1>
      <p className="mt-2 max-w-2xl text-sm text-foreground/75">
        {isFr
          ? "Modifiez le texte ci-dessous, puis enregistrez. Cochez « Page publiée » pour que les visiteurs la voient."
          : "Change the text below, then save. Check Published so visitors can see the page."}
      </p>
      <CmsPageEditor locale={locale as "fr" | "en"} initial={initial} />
    </Container>
  );
}
