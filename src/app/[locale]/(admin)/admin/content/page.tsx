import { getLocale } from "next-intl/server";

import { requireRole } from "@/server/auth/guards";
import { Container } from "@/ui/components/Container";

import { ContentAdminPanel } from "./panel";

export default async function AdminContentPage() {
  const locale = await getLocale();
  await requireRole(locale, ["admin"]);
  const title = locale === "en" ? "Site content" : "Contenu du site";
  const lead =
    locale === "en"
      ? "Phone, email, footer text and office addresses shown to visitors."
      : "Téléphone, courriel, textes du pied de page et adresses affichés aux visiteurs.";

  return (
    <Container className="py-8 sm:py-10">
      <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm text-foreground/80">{lead}</p>
      <ContentAdminPanel />
    </Container>
  );
}
