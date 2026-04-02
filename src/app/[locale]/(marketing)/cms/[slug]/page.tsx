import type { Metadata } from "next";
import { notFound } from "next/navigation";

import type { AppLocale } from "@/i18n/routing";
import { isAppLocale } from "@/i18n/routing";
import { getPublishedCmsPage } from "@/server/cms/cmsPagePublic";
import { Container } from "@/ui/components/Container";

import { CmsBlockRenderer } from "./CmsBlockRenderer";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isAppLocale(locale)) return {};
  const page = await getPublishedCmsPage(slug, locale);
  if (!page) return { title: "BlueWave" };
  const title = page.metaTitle?.trim() || page.title;
  const description = page.metaDescription?.trim() || undefined;
  return {
    title: `${title} | BlueWave`,
    description,
  };
}

export default async function PublicCmsPage({
  params,
}: Readonly<{
  params: Promise<{ locale: string; slug: string }>;
}>) {
  const { locale, slug } = await params;
  if (!isAppLocale(locale)) {
    notFound();
  }
  const appLocale = locale as AppLocale;
  const page = await getPublishedCmsPage(slug, locale);
  if (!page) {
    notFound();
  }

  return (
    <Container className="py-10 md:py-14">
      <article className="mx-auto max-w-3xl space-y-10">
        {page.blocks.map((block, i) => (
          <CmsBlockRenderer key={i} block={block} locale={appLocale} />
        ))}
      </article>
    </Container>
  );
}
