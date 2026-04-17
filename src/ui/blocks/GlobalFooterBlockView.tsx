import type { AppLocale, HomeFooterBlock } from "@/types/siteConfig";
import { Container } from "@/ui/components/Container";

export function GlobalFooterBlockView({ block, locale }: { block: HomeFooterBlock; locale: AppLocale }) {
  const text = locale === "fr" ? block.bottomText.fr : block.bottomText.en;
  return (
    <footer className="border-t border-foreground/10">
      <Container className="py-10">
        <div className="text-sm text-foreground/80">{text}</div>
      </Container>
    </footer>
  );
}

