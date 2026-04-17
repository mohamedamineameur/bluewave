import Image from "next/image";
import Link from "next/link";

import type { AppLocale, HomeHeroBlock, SiteAssets } from "@/types/siteConfig";
import { localizedPath } from "@/i18n/paths";
import { Button } from "@/ui/components/Button";
import { Card } from "@/ui/components/Card";
import { Container } from "@/ui/components/Container";

export function HomeHeroBlockView({
  block,
  locale,
  assets,
}: {
  block: HomeHeroBlock;
  locale: AppLocale;
  assets?: SiteAssets;
}) {
  const title = locale === "fr" ? block.title.fr : block.title.en;
  const subtitle = locale === "fr" ? block.subtitle.fr : block.subtitle.en;
  const logoSrc = assets?.logoPath || "/logo.png";
  const heroSrc = assets?.homeHeroImagePath || "/hero-worker-v2.png";

  return (
    <Container className="py-14 md:py-20">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <div>
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <div className="relative size-32 overflow-hidden rounded-[36px] ring-1 ring-foreground/10 shadow-sm md:size-40">
              <Image
                src={logoSrc}
                alt="BlueWave"
                fill
                priority
                className="object-cover"
                sizes="(max-width: 768px) 128px, 160px"
              />
            </div>
            <div>
              <div className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">BlueWave</div>
              <div className="mt-2 text-sm font-medium tracking-wide text-foreground/85 md:text-base">
                {locale === "fr" ? "Piscine et services résidentiels" : "Pool and residential services"}
              </div>
            </div>
          </div>
          <h1 className="mt-5 text-balance text-4xl font-semibold leading-tight tracking-tight text-foreground md:text-6xl">
            {title}
          </h1>
          <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-foreground/90 md:text-xl">{subtitle}</p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link href={`/${locale}${localizedPath(locale, "book")}`}>
              <Button size="lg">{locale === "fr" ? "Réserver" : "Book"}</Button>
            </Link>
            <Link href={`/${locale}${localizedPath(locale, "quote")}`}>
              <Button variant="secondary" size="lg">
                {locale === "fr" ? "Soumission" : "Quote"}
              </Button>
            </Link>
          </div>
          <div className="mt-8 inline-flex items-center gap-3 rounded-full bg-background/90 px-4 py-2 text-sm font-medium text-foreground/90 ring-1 ring-foreground/15 backdrop-blur">
            <span className="text-primary">★★★★★</span>
            <span>{locale === "fr" ? "Noté 5/5 par nos clients" : "Rated 5/5 by customers"}</span>
          </div>
        </div>

        <Card className="p-0">
          <div className="relative overflow-hidden rounded-3xl">
            <div className="relative aspect-[16/11]">
              <Image
                src={heroSrc}
                alt={locale === "fr" ? "Technicien en intervention" : "Technician at work"}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
              <div className="absolute bottom-6 left-6 right-6">
                <div className="inline-flex items-center gap-2 rounded-full bg-black/45 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/15 backdrop-blur">
                  <span className="text-white/90">{locale === "fr" ? "Gatineau/Ottawa" : "Gatineau/Ottawa"}</span>
                  <span className="text-white/50">•</span>
                  <span className="text-white/90">{locale === "fr" ? "Piscine & maison" : "Pool & home"}</span>
                </div>
                <div className="mt-3 text-xl font-semibold tracking-tight text-white md:text-2xl">
                  {locale === "fr" ? "Une équipe fiable" : "A reliable team"}
                </div>
                <div className="mt-1 text-sm text-white/85">
                  {locale === "fr" ? "Réservation rapide, exécution soignée" : "Fast booking, high-quality execution"}
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </Container>
  );
}

