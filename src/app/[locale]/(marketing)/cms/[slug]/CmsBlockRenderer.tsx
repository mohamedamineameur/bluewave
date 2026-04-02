import Link from "next/link";

import type { AppLocale } from "@/i18n/routing";
import { Button } from "@/ui/components/Button";
import type { CmsBlock } from "@/server/cms/cmsBlocks";

export function CmsBlockRenderer({ block, locale }: { block: CmsBlock; locale: AppLocale }) {
  switch (block.type) {
    case "hero":
      return (
        <div className="space-y-3 rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6">
          <h1 className="text-balance text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
            {locale === "fr" ? block.titleFr : block.titleEn}
          </h1>
          {(locale === "fr" ? block.subtitleFr : block.subtitleEn) ? (
            <p className="max-w-2xl text-pretty text-lg text-foreground/85">
              {locale === "fr" ? block.subtitleFr : block.subtitleEn}
            </p>
          ) : null}
        </div>
      );
    case "heading": {
      const Tag = block.level === 2 ? "h2" : "h3";
      return (
        <Tag className="text-xl font-semibold tracking-tight text-foreground md:text-2xl">
          {locale === "fr" ? block.textFr : block.textEn}
        </Tag>
      );
    }
    case "paragraph":
      return (
        <p className="max-w-3xl whitespace-pre-wrap text-sm leading-relaxed text-foreground/85 md:text-base">
          {locale === "fr" ? block.textFr : block.textEn}
        </p>
      );
    case "cta": {
      const variant = block.variant === "secondary" ? "secondary" : "primary";
      return (
        <div>
          <Link href={block.href}>
            <Button size="lg" variant={variant}>
              {locale === "fr" ? block.labelFr : block.labelEn}
            </Button>
          </Link>
        </div>
      );
    }
    default:
      return null;
  }
}
