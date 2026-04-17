import type { AppLocale, HomeFaqBlock } from "@/types/siteConfig";
import { Container } from "@/ui/components/Container";

export function HomeFaqBlockView({ block, locale }: { block: HomeFaqBlock; locale: AppLocale }) {
  return (
    <section className="border-t border-foreground/10 bg-background py-14">
      <Container className="max-w-3xl space-y-3">
        {block.items.map((it) => {
          const q = locale === "fr" ? it.question.fr : it.question.en;
          const a = locale === "fr" ? it.answer.fr : it.answer.en;
          return (
            <details
              key={it.id}
              className="group rounded-2xl border border-foreground/10 bg-foreground/[0.02] px-4 py-1 dark:bg-white/[0.02]"
            >
              <summary className="cursor-pointer list-none py-4 pr-2 text-left text-base font-semibold text-foreground marker:content-none [&::-webkit-details-marker]:hidden">
                {q}
              </summary>
              <div className="border-t border-foreground/10 pb-4 pt-3 text-sm leading-relaxed text-foreground/85">{a}</div>
            </details>
          );
        })}
      </Container>
    </section>
  );
}
