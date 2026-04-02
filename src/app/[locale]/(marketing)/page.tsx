import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { localizedPath } from "@/i18n/paths";
import { Button } from "@/ui/components/Button";
import { Card } from "@/ui/components/Card";
import { Container } from "@/ui/components/Container";
import { isAppLocale } from "@/i18n/routing";
import { notFound } from "next/navigation";
import { getHomeHeroOverrides } from "@/server/content/siteContentService";
import { marketingMetadata } from "@/seo/metadata";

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

  const tHome = await getTranslations({ locale, namespace: "Home" });
  const tBrand = await getTranslations({ locale, namespace: "Brand" });
  const homeOverrides = await getHomeHeroOverrides();

  const heroTitle =
    locale === "fr"
      ? (homeOverrides.titleFr ?? tHome("heroTitle"))
      : (homeOverrides.titleEn ?? tHome("heroTitle"));
  const heroSubtitle =
    locale === "fr"
      ? (homeOverrides.subtitleFr ?? tHome("heroSubtitle"))
      : (homeOverrides.subtitleEn ?? tHome("heroSubtitle"));
  const heroImage = homeOverrides.imagePath ?? "/hero-worker-v2.png";

  return (
    <div className="relative">
      <Container className="py-14 md:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <div className="relative size-32 overflow-hidden rounded-[36px] ring-1 ring-foreground/10 shadow-sm md:size-40">
                <Image
                  src="/logo.png"
                  alt="BlueWave"
                  fill
                  priority
                  className="object-cover"
                  sizes="(max-width: 768px) 128px, 160px"
                />
              </div>
              <div>
                <div className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
                  BlueWave
                </div>
                <div className="mt-2 text-sm font-medium tracking-wide text-foreground/85 md:text-base">
                  {tBrand("tagline")}
                </div>
              </div>
            </div>
            <h1 className="mt-5 text-balance text-4xl font-semibold leading-tight tracking-tight text-foreground md:text-6xl">
              {heroTitle}
            </h1>
            <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-foreground/90 md:text-xl">
              {heroSubtitle}
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Link href={`/${locale}${localizedPath(locale, "book")}`}>
                <Button size="lg">{tHome("ctaPrimary")}</Button>
              </Link>
              <Link href={`/${locale}${localizedPath(locale, "quote")}`}>
                <Button variant="secondary" size="lg">
                  {tHome("ctaSecondary")}
                </Button>
              </Link>
            </div>
            <div className="mt-8 inline-flex items-center gap-3 rounded-full bg-background/90 px-4 py-2 text-sm font-medium text-foreground/90 ring-1 ring-foreground/15 backdrop-blur">
              <span className="text-primary">★★★★★</span>
              <span>{tHome("trustLine")}</span>
            </div>
          </div>

          <Card className="p-0">
            <div className="relative overflow-hidden rounded-3xl">
              <div className="relative aspect-[16/11]">
                <Image
                  src={heroImage}
                  alt={tHome("heroImageAlt")}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-top"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
                <div className="absolute bottom-6 left-6 right-6">
                  <div className="inline-flex items-center gap-2 rounded-full bg-black/45 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/15 backdrop-blur">
                    <span className="text-white/90">{tHome("panelChipLocation")}</span>
                    <span className="text-white/50">•</span>
                    <span className="text-white/90">{tHome("panelChipServices")}</span>
                  </div>
                  <div className="mt-3 text-xl font-semibold tracking-tight text-white md:text-2xl">
                    {tHome("panelTitle")}
                  </div>
                  <div className="mt-1 text-sm text-white/85">{tHome("panelSubtitle")}</div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </Container>

      <div className="border-t border-foreground/10 bg-surface/70">
        <Container className="py-14">
          <div className="grid gap-5 md:grid-cols-3">
            <Card>
              <div className="text-sm font-medium text-foreground/85">{tHome("featureReactivity")}</div>
              <div className="mt-2 text-lg font-semibold tracking-tight">{tHome("featureReactivityTitle")}</div>
              <div className="mt-2 text-sm text-foreground/85">{tHome("featureReactivityText")}</div>
            </Card>
            <Card>
              <div className="text-sm font-medium text-foreground/85">{tHome("featureQuality")}</div>
              <div className="mt-2 text-lg font-semibold tracking-tight">{tHome("featureQualityTitle")}</div>
              <div className="mt-2 text-sm text-foreground/85">{tHome("featureQualityText")}</div>
            </Card>
            <Card>
              <div className="text-sm font-medium text-foreground/85">{tHome("featureSimplicity")}</div>
              <div className="mt-2 text-lg font-semibold tracking-tight">{tHome("featureSimplicityTitle")}</div>
              <div className="mt-2 text-sm text-foreground/85">{tHome("featureSimplicityText")}</div>
            </Card>
          </div>
        </Container>
      </div>
    </div>
  );
}

