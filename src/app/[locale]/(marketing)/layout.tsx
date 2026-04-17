import type { CSSProperties, ReactNode } from "react";

import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import type { AppLocale } from "@/i18n/routing";
import { isAppLocale } from "@/i18n/routing";
import { localizedPath } from "@/i18n/paths";
import { Button } from "@/ui/components/Button";
import { Container } from "@/ui/components/Container";
import { getPublishedCmsNavLinks } from "@/server/cms/cmsPagePublic";
import { getFooterStructure, getSiteContactSettings } from "@/server/content/siteContentService";
import { getPublishedSiteConfig } from "@/server/siteConfig/siteConfigService";
import { siteThemeToCssVars } from "@/server/siteConfig/themeCssVars";
import { ChatWidget } from "./ChatWidget";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { MobileMenu } from "./MobileMenu";

export const dynamic = "force-dynamic";

function cssVarsToInlineRule(selector: string, vars: Record<string, string>): string {
  const entries = Object.entries(vars)
    .filter(([, v]) => typeof v === "string" && v.trim().length > 0)
    .map(([k, v]) => `${k}:${v};`)
    .join("");
  return `${selector}{${entries}}`;
}

export default async function MarketingLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const resolvedParams = await params;
  if (!isAppLocale(resolvedParams.locale)) {
    notFound();
  }
  const locale: AppLocale = resolvedParams.locale;
  const t = await getTranslations({ locale, namespace: "Nav" });
  const tQuick = await getTranslations({ locale, namespace: "QuickActions" });
  const [contact, footerColumns, cmsNavLinks, publishedConfig] = await Promise.all([
    getSiteContactSettings(),
    getFooterStructure(),
    getPublishedCmsNavLinks(locale),
    getPublishedSiteConfig(),
  ]);
  const phone = contact.phone;

  const themeStyle = siteThemeToCssVars(publishedConfig.config) as unknown as CSSProperties;
  const theme = publishedConfig.config.theme.colors;
  const agentName =
    locale === "fr"
      ? publishedConfig.config.ai?.name?.fr ?? "Sophie"
      : publishedConfig.config.ai?.name?.en ?? "Sophie";
  const agentAvatarSrc = publishedConfig.config.assets?.aiAgentAvatarPath ?? "/chat-sophie-avatar.png";

  const themeVars = themeStyle as unknown as Record<string, string>;
  const marketingCss = [
    cssVarsToInlineRule("body", themeVars),
    // Force page background/text on marketing routes regardless of component coverage.
    `body{background:${theme.background};color:${theme.foreground};}`,
    `body{background-image:radial-gradient(900px 500px at 15% -10%, color-mix(in oklab, ${theme.primary} 12%, transparent), transparent 55%),radial-gradient(900px 500px at 85% 0%, color-mix(in oklab, ${theme.primary} 10%, transparent), transparent 55%);background-repeat:no-repeat;}`,
  ].join("\n");

  return (
    <div
      className="flex min-h-dvh flex-col"
      style={{
      }}
    >
      <style>{marketingCss}</style>
      <header className="sticky top-0 z-20 border-b border-foreground/10 bg-background/70 backdrop-blur">
        <Container className="flex h-16 items-center justify-between gap-4">
          <Link
            href={`/${locale}`}
            className="inline-flex items-center gap-3 text-base font-semibold tracking-tight text-foreground"
          >
            <span className="relative size-12 overflow-hidden rounded-3xl ring-1 ring-foreground/10">
              <Image
                src="/logo.png"
                alt="BlueWave"
                fill
                priority
                sizes="48px"
                className="object-cover"
              />
            </span>
            <span className="text-[15px] font-semibold tracking-tight sm:text-base">BlueWave</span>
          </Link>
          <nav className="hidden min-w-0 flex-1 flex-wrap items-center justify-center gap-x-6 gap-y-1 px-2 md:flex">
            <Link
              href={`/${locale}${localizedPath(locale, "services")}`}
              className="text-sm font-medium text-foreground/80 hover:text-foreground"
            >
              {t("services")}
            </Link>
            <Link
              href={`/${locale}${localizedPath(locale, "catalog")}`}
              className="text-sm font-medium text-foreground/80 hover:text-foreground"
            >
              {t("catalog")}
            </Link>
            <Link
              href={`/${locale}${localizedPath(locale, "reviews")}`}
              className="text-sm font-medium text-foreground/80 hover:text-foreground"
            >
              {t("reviews")}
            </Link>
            <Link
              href={`/${locale}${localizedPath(locale, "quote")}`}
              className="text-sm font-medium text-foreground/80 hover:text-foreground"
            >
              {t("quote")}
            </Link>
            {cmsNavLinks.map((item) => (
              <Link
                key={item.slug}
                href={`/${locale}/cms/${item.slug}`}
                className="text-sm font-medium text-foreground/80 hover:text-foreground"
              >
                {item.title}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <div className="md:hidden">
              <MobileMenu
                items={[
                  { href: `/${locale}${localizedPath(locale, "services")}`, label: t("services") },
                  { href: `/${locale}${localizedPath(locale, "catalog")}`, label: t("catalog") },
                  { href: `/${locale}${localizedPath(locale, "reviews")}`, label: t("reviews") },
                  { href: `/${locale}${localizedPath(locale, "quote")}`, label: t("quote") },
                  ...cmsNavLinks.map((item) => ({
                    href: `/${locale}/cms/${item.slug}`,
                    label: item.title,
                  })),
                ]}
                currentLocale={locale}
                bookHref={`/${locale}${localizedPath(locale, "book")}`}
                bookLabel={t("book")}
              />
            </div>
            <a
              href={`tel:${phone}`}
              className="hidden text-sm font-medium text-foreground/85 hover:text-foreground md:inline-flex"
            >
              {phone}
            </a>
            <div className="hidden items-center gap-3 md:flex">
              <LocaleSwitcher />
              <Link href={`/${locale}${localizedPath(locale, "book")}`}>
                <Button size="sm">{t("book")}</Button>
              </Link>
            </div>
          </div>
        </Container>
      </header>
      <main className="flex-1">{children}</main>
      <div className="fixed bottom-6 right-4 z-30 flex flex-col gap-3 md:hidden">
        <a
          href={`tel:${phone}`}
          aria-label={tQuick("call")}
          className="grid size-11 place-items-center rounded-full bg-background/90 text-foreground shadow-sm ring-1 ring-foreground/15 backdrop-blur transition-colors hover:bg-background"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M6.6 10.8c1.3 2.6 3.9 5.2 6.5 6.5l2.2-2.2c.3-.3.8-.4 1.2-.2 1 .3 2 .5 3.1.5.7 0 1.2.5 1.2 1.2V20c0 .7-.5 1.2-1.2 1.2C10.5 21.2 2.8 13.5 2.8 4.4c0-.7.5-1.2 1.2-1.2h3.6c.7 0 1.2.5 1.2 1.2 0 1.1.2 2.1.5 3.1.1.4 0 .9-.3 1.2L6.6 10.8z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </a>

        <Link
          href={`/${locale}${localizedPath(locale, "book")}`}
          aria-label={tQuick("book")}
          className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm ring-1 ring-primary/25 transition-colors hover:bg-primary/90"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M7 3v3M17 3v3M4.5 8.5h15"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M6.5 6h11A2.5 2.5 0 0 1 20 8.5v11A2.5 2.5 0 0 1 17.5 22h-11A2.5 2.5 0 0 1 4 19.5v-11A2.5 2.5 0 0 1 6.5 6z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M8 12h8M8 16h6"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </Link>
      </div>
      <footer className="border-t border-foreground/10 py-10">
        <Container className="space-y-8 text-sm text-foreground/70">
          <div className="grid gap-8 md:grid-cols-4">
            {footerColumns.map((column) => (
              <div key={column.id}>
                <h3 className="text-sm font-semibold text-foreground">
                  {locale === "fr" ? column.titleFr : column.titleEn}
                </h3>
                <div className="mt-3 flex flex-col gap-2">
                  {column.links.map((link) =>
                    link.isExternal ? (
                      <a
                        key={link.id}
                        href={link.href}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:text-foreground"
                      >
                        {locale === "fr" ? link.labelFr : link.labelEn}
                      </a>
                    ) : (
                      <Link key={link.id} href={link.href} className="hover:text-foreground">
                        {locale === "fr" ? link.labelFr : link.labelEn}
                      </Link>
                    ),
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>© {new Date().getFullYear()} BlueWave</div>
            <div>{locale === "fr" ? contact.footerBottom.fr : contact.footerBottom.en}</div>
          </div>
        </Container>
      </footer>
      <ChatWidget locale={locale} agentName={agentName} avatarSrc={agentAvatarSrc} />
    </div>
  );
}

