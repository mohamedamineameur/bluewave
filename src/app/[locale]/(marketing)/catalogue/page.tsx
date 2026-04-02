import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";

import { isAppLocale } from "@/i18n/routing";
import type { AppLocale } from "@/i18n/routing";
import { marketingMetadata } from "@/seo/metadata";

import { CatalogPageContent } from "../CatalogPageContent";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) return {};

  return marketingMetadata({
    locale,
    titleFr: "BlueWave | Catalogue des services et tarifs",
    titleEn: "BlueWave | Service catalog and pricing",
    descriptionFr:
      "Catalogue des prestations piscine et maison à Gatineau et Ottawa : durées et tarifs indicatifs.",
    descriptionEn:
      "Pool and home service catalog for Gatineau and Ottawa: durations and indicative pricing.",
    pathFr: "/fr/catalogue",
    pathEn: "/en/catalog",
  });
}

export default async function CataloguePageFr({
  params,
}: Readonly<{
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!isAppLocale(locale)) {
    notFound();
  }
  if (locale === "en") {
    redirect("/en/catalog");
  }
  if (locale !== "fr") {
    notFound();
  }

  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Catalog" });

  return (
    <CatalogPageContent
      locale={locale as AppLocale}
      copy={{
        title: t("title"),
        intro: t("intro"),
        empty: t("empty"),
        durationLabel: t("durationLabel"),
        fromPrice: t("fromPrice"),
        ctaBook: t("ctaBook"),
        ctaQuote: t("ctaQuote"),
        linkServices: t("linkServices"),
      }}
    />
  );
}
