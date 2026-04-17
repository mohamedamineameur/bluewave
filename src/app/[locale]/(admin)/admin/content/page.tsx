import { getLocale } from "next-intl/server";

import { requireRole } from "@/server/auth/guards";
import { Container } from "@/ui/components/Container";

import { ContentAdminPanel } from "./panel";

export default async function AdminContentPage() {
  const locale = await getLocale();
  await requireRole(locale, ["admin"]);
  const title =
    locale === "en" ? "Your public website" : "Votre site public";
  const lead =
    locale === "en"
      ? "Change what visitors see—colours, home page, extra pages, contact and footer—without touching code. Start with the four cards below."
      : "Modifiez ce que les visiteurs voient—couleurs, page d’accueil, pages en plus, contact et pied de page—sans toucher au code. Commencez par les quatre cartes ci-dessous.";

  return (
    <Container className="py-8 sm:py-10">
      <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm text-foreground/80">{lead}</p>
      <ContentAdminPanel />
    </Container>
  );
}
