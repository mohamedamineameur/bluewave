import Link from "next/link";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { formatDurationMinutes, formatMoney } from "@/lib/localeFormat";
import { localizedPath } from "@/i18n/paths";
import { isAppLocale } from "@/i18n/routing";
import type { AppLocale } from "@/i18n/routing";
import { getPublicCatalog } from "@/server/catalog/publicCatalogService";
import { marketingMetadata } from "@/seo/metadata";
import { Button } from "@/ui/components/Button";
import { Card } from "@/ui/components/Card";
import { Container } from "@/ui/components/Container";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) return {};

  return marketingMetadata({
    locale,
    titleFr: "BlueWave | Services piscines et entretien maison",
    titleEn: "BlueWave | Pool and Home Maintenance Services",
    descriptionFr:
      "Piscines (ouverture, fermeture, entretien, réparations) et homme à tout faire à Gatineau/Ottawa. Catalogue à jour.",
    descriptionEn:
      "Pools (opening, closing, maintenance, repairs) and handyman services in Gatineau/Ottawa. Up-to-date catalog.",
    pathFr: "/fr/services",
    pathEn: "/en/services",
  });
}

export default async function ServicesPage({
  params,
}: Readonly<{
  params: Promise<{ locale: string }>;
}>) {
  const { locale: localeParam } = await params;
  if (!isAppLocale(localeParam)) {
    notFound();
  }
  const locale = localeParam as AppLocale;

  const t = await getTranslations({ locale, namespace: "Services" });
  const groups = await getPublicCatalog(locale);
  const catalogPath = localizedPath(locale, "catalog");

  const poolGroup = groups.find((g) => g.categoryKey === "pool");
  const handymanGroup = groups.find((g) => g.categoryKey === "handyman");
  const previewPool = poolGroup?.offerings.slice(0, 3) ?? [];
  const previewHandyman = handymanGroup?.offerings.slice(0, 3) ?? [];

  return (
    <Container className="py-14 md:py-20">
      <div className="max-w-3xl">
        <h1 className="text-balance text-4xl font-semibold tracking-tight text-foreground md:text-5xl">
          {t("title")}
        </h1>
        <p className="mt-5 text-pretty text-lg leading-relaxed text-foreground/85">{t("intro")}</p>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        <Card className="p-8">
          <div className="text-xs font-semibold uppercase tracking-wide text-primary">{t("poolKicker")}</div>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">{t("poolTitle")}</h2>
          <p className="mt-3 text-sm leading-relaxed text-foreground/85">{t("poolLead")}</p>
          <ul className="mt-5 space-y-2 text-sm text-foreground/85">
            <li className="flex gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
              <span>{t("poolBullet1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
              <span>{t("poolBullet2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
              <span>{t("poolBullet3")}</span>
            </li>
          </ul>
        </Card>
        <Card className="p-8">
          <div className="text-xs font-semibold uppercase tracking-wide text-primary">{t("handymanKicker")}</div>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">{t("handymanTitle")}</h2>
          <p className="mt-3 text-sm leading-relaxed text-foreground/85">{t("handymanLead")}</p>
          <ul className="mt-5 space-y-2 text-sm text-foreground/85">
            <li className="flex gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
              <span>{t("handymanBullet1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
              <span>{t("handymanBullet2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
              <span>{t("handymanBullet3")}</span>
            </li>
          </ul>
        </Card>
      </div>

      <div className="mt-14 rounded-3xl bg-surface/80 p-8 ring-1 ring-foreground/10 md:p-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">{t("previewTitle")}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-foreground/80">{t("previewLead")}</p>
          </div>
          <Link href={`/${locale}${catalogPath}`} className="shrink-0">
            <Button variant="secondary" size="md">
              {t("ctaFullCatalog")}
            </Button>
          </Link>
        </div>

        {groups.length === 0 ? (
          <p className="mt-8 text-sm text-foreground/75">{t("previewEmpty")}</p>
        ) : (
          <div className="mt-8 grid gap-8 md:grid-cols-2">
            {previewPool.length > 0 ? (
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wide text-foreground/70">
                  {poolGroup?.categoryTitle}
                </h3>
                <ul className="mt-4 space-y-3">
                  {previewPool.map((o) => (
                    <li
                      key={o.id}
                      className="flex flex-wrap items-baseline justify-between gap-2 border-b border-foreground/10 pb-3 text-sm"
                    >
                      <span className="font-medium text-foreground">{o.title}</span>
                      <span className="text-foreground/80">
                        {formatDurationMinutes(o.baseDurationMin, locale)} ·{" "}
                        {formatMoney(o.basePriceCents, o.currency, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {previewHandyman.length > 0 ? (
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wide text-foreground/70">
                  {handymanGroup?.categoryTitle}
                </h3>
                <ul className="mt-4 space-y-3">
                  {previewHandyman.map((o) => (
                    <li
                      key={o.id}
                      className="flex flex-wrap items-baseline justify-between gap-2 border-b border-foreground/10 pb-3 text-sm"
                    >
                      <span className="font-medium text-foreground">{o.title}</span>
                      <span className="text-foreground/80">
                        {formatDurationMinutes(o.baseDurationMin, locale)} ·{" "}
                        {formatMoney(o.basePriceCents, o.currency, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        )}
      </div>

      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Link href={`/${locale}${localizedPath(locale, "book")}`}>
          <Button size="lg">{t("ctaBook")}</Button>
        </Link>
        <Link href={`/${locale}${localizedPath(locale, "quote")}`}>
          <Button variant="secondary" size="lg">
            {t("ctaQuote")}
          </Button>
        </Link>
      </div>
    </Container>
  );
}
