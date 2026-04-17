import type { AppLocale, HomeTestimonialsBlock } from "@/types/siteConfig";
import { Card } from "@/ui/components/Card";
import { Container } from "@/ui/components/Container";

export function HomeTestimonialsBlockView({ block, locale }: { block: HomeTestimonialsBlock; locale: AppLocale }) {
  return (
    <section className="border-t border-foreground/10 bg-surface/40 py-14">
      <Container>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {block.items.map((it) => {
            const quote = locale === "fr" ? it.quote.fr : it.quote.en;
            const author = locale === "fr" ? it.author.fr : it.author.en;
            const role = it.role ? (locale === "fr" ? it.role.fr : it.role.en) : "";
            return (
              <Card key={it.id} className="flex flex-col p-6">
                <p className="text-pretty text-sm leading-relaxed text-foreground/90 md:text-base">&ldquo;{quote}&rdquo;</p>
                <div className="mt-4 border-t border-foreground/10 pt-4">
                  <div className="text-sm font-semibold text-foreground">{author}</div>
                  {role.trim() ? <div className="mt-1 text-xs text-foreground/65">{role}</div> : null}
                </div>
              </Card>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
