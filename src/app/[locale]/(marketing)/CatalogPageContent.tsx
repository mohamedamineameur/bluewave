import Link from "next/link";

import type { AppLocale } from "@/i18n/routing";
import { formatDurationMinutes, formatMoney } from "@/lib/localeFormat";
import { localizedPath } from "@/i18n/paths";
import { getPublicCatalog } from "@/server/catalog/publicCatalogService";
import { Button } from "@/ui/components/Button";
import { Card } from "@/ui/components/Card";
import { Container } from "@/ui/components/Container";

type CatalogCopy = {
  title: string;
  intro: string;
  empty: string;
  durationLabel: string;
  fromPrice: string;
  ctaBook: string;
  ctaQuote: string;
  linkServices: string;
};

export async function CatalogPageContent({
  locale,
  copy,
}: Readonly<{
  locale: AppLocale;
  copy: CatalogCopy;
}>) {
  const groups = await getPublicCatalog(locale);

  return (
    <Container className="py-14 md:py-20">
      <div className="max-w-3xl">
        <h1 className="text-balance text-4xl font-semibold tracking-tight text-foreground md:text-5xl">
          {copy.title}
        </h1>
        <p className="mt-5 text-pretty text-lg leading-relaxed text-foreground/85">{copy.intro}</p>
      </div>

      {groups.length === 0 ? (
        <p className="mt-12 text-foreground/80">{copy.empty}</p>
      ) : (
        <div className="mt-12 flex flex-col gap-14">
          {groups.map((group) => (
            <section key={group.categoryKey} aria-labelledby={`cat-${group.categoryKey}`}>
              <h2
                id={`cat-${group.categoryKey}`}
                className="text-2xl font-semibold tracking-tight text-foreground"
              >
                {group.categoryTitle}
              </h2>
              <ul className="mt-6 grid gap-4 md:grid-cols-2">
                {group.offerings.map((item) => (
                  <li key={item.id}>
                    <Card className="h-full p-6">
                      <div className="flex flex-col gap-3">
                        <div className="text-lg font-semibold tracking-tight text-foreground">
                          {item.title}
                        </div>
                        {item.description ? (
                          <p className="text-sm leading-relaxed text-foreground/80">{item.description}</p>
                        ) : null}
                        <div className="mt-auto flex flex-wrap items-baseline justify-between gap-2 border-t border-foreground/10 pt-4 text-sm text-foreground/85">
                          <span>
                            {copy.durationLabel}{" "}
                            <span className="font-medium text-foreground">
                              {formatDurationMinutes(item.baseDurationMin, locale)}
                            </span>
                          </span>
                          <span className="font-semibold text-foreground">
                            {copy.fromPrice}{" "}
                            {formatMoney(item.basePriceCents, item.currency, locale)}
                          </span>
                        </div>
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <div className="mt-14 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Link href={`/${locale}${localizedPath(locale, "book")}`}>
          <Button size="lg">{copy.ctaBook}</Button>
        </Link>
        <Link href={`/${locale}${localizedPath(locale, "quote")}`}>
          <Button variant="secondary" size="lg">
            {copy.ctaQuote}
          </Button>
        </Link>
        <Link
          href={`/${locale}${localizedPath(locale, "services")}`}
          className="text-sm font-medium text-foreground/80 underline-offset-4 hover:text-foreground hover:underline sm:ml-2"
        >
          {copy.linkServices}
        </Link>
      </div>
    </Container>
  );
}
