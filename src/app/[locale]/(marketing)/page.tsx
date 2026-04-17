import type { Metadata } from "next";

import { isAppLocale } from "@/i18n/routing";
import { notFound } from "next/navigation";
import { marketingMetadata } from "@/seo/metadata";
import { getPublishedSiteConfig } from "@/server/siteConfig/siteConfigService";
import { BlockRenderer } from "@/ui/blocks/BlockRenderer";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) return {};

  return marketingMetadata({
    locale,
    titleFr: "BlueWave | Services piscine et maison",
    titleEn: "BlueWave | Pool and Home Services",
    descriptionFr:
      "Services piscine et homme à tout faire à Gatineau/Ottawa. Réservez en 60 secondes.",
    descriptionEn:
      "Pool and handyman services in Gatineau/Ottawa. Book in 60 seconds.",
    pathFr: "/fr",
    pathEn: "/en",
  });
}

export default async function MarketingHomePage({
  params,
}: Readonly<{
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!isAppLocale(locale)) {
    notFound();
  }

  const { config } = await getPublishedSiteConfig();
  const blocks = config.pages.home.blocks;

  return (
    <div className="relative">
      {blocks.map((block) => (
        <BlockRenderer key={block.id} block={block} locale={locale} assets={config.assets} />
      ))}
    </div>
  );
}

