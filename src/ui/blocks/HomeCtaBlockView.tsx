import Link from "next/link";

import type { AppLocale, HomeCtaBlock } from "@/types/siteConfig";
import { Button } from "@/ui/components/Button";
import { Container } from "@/ui/components/Container";

export function HomeCtaBlockView({ block, locale }: { block: HomeCtaBlock; locale: AppLocale }) {
  const title = locale === "fr" ? block.title.fr : block.title.en;
  const description = block.description
    ? locale === "fr"
      ? block.description.fr
      : block.description.en
    : "";
  const primaryLabel = locale === "fr" ? block.primaryLabel.fr : block.primaryLabel.en;
  const primaryPath = locale === "fr" ? block.primaryHref.fr : block.primaryHref.en;
  const secondaryLabel =
    block.secondaryLabel && block.secondaryHref
      ? locale === "fr"
        ? block.secondaryLabel.fr
        : block.secondaryLabel.en
      : null;
  const secondaryPath =
    block.secondaryLabel && block.secondaryHref
      ? locale === "fr"
        ? block.secondaryHref.fr
        : block.secondaryHref.en
      : null;

  return (
    <section className="border-t border-foreground/10 bg-primary/[0.07] py-14 dark:bg-primary/[0.12]">
      <Container className="flex flex-col items-start gap-6 text-center sm:text-left md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <h2 className="text-balance text-2xl font-semibold tracking-tight text-foreground md:text-3xl">{title}</h2>
          {description.trim() ? (
            <p className="mt-3 text-pretty text-base leading-relaxed text-foreground/85 md:text-lg">{description}</p>
          ) : null}
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:justify-end">
          <Link href={`/${locale}${primaryPath}`} className="sm:min-w-[10rem]">
            <Button className="w-full min-h-11 sm:w-auto" size="lg">
              {primaryLabel}
            </Button>
          </Link>
          {secondaryLabel && secondaryPath ? (
            <Link href={`/${locale}${secondaryPath}`} className="sm:min-w-[10rem]">
              <Button variant="secondary" className="w-full min-h-11 sm:w-auto" size="lg">
                {secondaryLabel}
              </Button>
            </Link>
          ) : null}
        </div>
      </Container>
    </section>
  );
}
