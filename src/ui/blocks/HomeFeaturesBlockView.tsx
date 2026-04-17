import type { AppLocale, HomeFeaturesBlock } from "@/types/siteConfig";
import { Card } from "@/ui/components/Card";
import { Container } from "@/ui/components/Container";

export function HomeFeaturesBlockView({ block, locale }: { block: HomeFeaturesBlock; locale: AppLocale }) {
  return (
    <div className="border-t border-foreground/10 bg-surface/70">
      <Container className="py-14">
        <div className="grid gap-5 md:grid-cols-3">
          {block.items.map((it) => (
            <Card key={it.id}>
              <div className="text-lg font-semibold tracking-tight">
                {locale === "fr" ? it.title.fr : it.title.en}
              </div>
              <div className="mt-2 text-sm text-foreground/85">{locale === "fr" ? it.text.fr : it.text.en}</div>
            </Card>
          ))}
        </div>
      </Container>
    </div>
  );
}

