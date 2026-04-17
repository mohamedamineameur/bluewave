import type { AppLocale, HomeProseBlock } from "@/types/siteConfig";
import { Container } from "@/ui/components/Container";

export function HomeProseBlockView({ block, locale }: { block: HomeProseBlock; locale: AppLocale }) {
  const title = locale === "fr" ? block.title.fr : block.title.en;
  const body = locale === "fr" ? block.body.fr : block.body.en;

  return (
    <section className="border-t border-foreground/10 bg-background py-14">
      <Container className="max-w-3xl">
        <h2 className="text-balance text-2xl font-semibold tracking-tight text-foreground md:text-3xl">{title}</h2>
        <div className="mt-6 whitespace-pre-line text-pretty text-base leading-relaxed text-foreground/88 md:text-lg">
          {body}
        </div>
      </Container>
    </section>
  );
}
