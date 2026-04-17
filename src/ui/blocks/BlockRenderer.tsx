import type { AppLocale, SiteAssets, SiteBlock } from "@/types/siteConfig";

import { GlobalFooterBlockView } from "./GlobalFooterBlockView";
import { HomeCtaBlockView } from "./HomeCtaBlockView";
import { HomeFaqBlockView } from "./HomeFaqBlockView";
import { HomeFeaturesBlockView } from "./HomeFeaturesBlockView";
import { HomeHeroBlockView } from "./HomeHeroBlockView";
import { HomeProseBlockView } from "./HomeProseBlockView";
import { HomeTestimonialsBlockView } from "./HomeTestimonialsBlockView";

export function BlockRenderer({
  block,
  locale,
  assets,
}: {
  block: SiteBlock;
  locale: AppLocale;
  assets?: SiteAssets;
}) {
  switch (block.type) {
    case "home.hero":
      return <HomeHeroBlockView block={block} locale={locale} assets={assets} />;
    case "home.features":
      return <HomeFeaturesBlockView block={block} locale={locale} />;
    case "global.footer":
      return <GlobalFooterBlockView block={block} locale={locale} />;
    case "home.cta":
      return <HomeCtaBlockView block={block} locale={locale} />;
    case "home.prose":
      return <HomeProseBlockView block={block} locale={locale} />;
    case "home.testimonials":
      return <HomeTestimonialsBlockView block={block} locale={locale} />;
    case "home.faq":
      return <HomeFaqBlockView block={block} locale={locale} />;
    default: {
      const _exhaustive: never = block;
      return null;
    }
  }
}

