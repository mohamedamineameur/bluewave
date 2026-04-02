import type { Metadata } from "next";

import type { AppLocale } from "@/i18n/routing";

const SITE_URL = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

export function getMetadataBase() {
  return new URL(SITE_URL);
}

export function localizedAlternates(pathFr: string, pathEn: string) {
  return {
    canonical: pathFr,
    languages: {
      fr: pathFr,
      en: pathEn,
    },
  } as const;
}

export function marketingMetadata(params: {
  locale: AppLocale;
  titleFr: string;
  titleEn: string;
  descriptionFr: string;
  descriptionEn: string;
  pathFr: string;
  pathEn: string;
}): Metadata {
  const isFr = params.locale === "fr";
  const title = isFr ? params.titleFr : params.titleEn;
  const description = isFr ? params.descriptionFr : params.descriptionEn;
  const canonical = isFr ? params.pathFr : params.pathEn;

  return {
    metadataBase: getMetadataBase(),
    title,
    description,
    alternates: localizedAlternates(params.pathFr, params.pathEn),
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "BlueWave",
      locale: isFr ? "fr_CA" : "en_CA",
      type: "website",
      images: [{ url: "/hero-worker-v2.png" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/hero-worker-v2.png"],
    },
  };
}

