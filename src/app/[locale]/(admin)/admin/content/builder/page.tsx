import { getLocale } from "next-intl/server";

import { requireRole } from "@/server/auth/guards";
import { Container } from "@/ui/components/Container";

import { SiteBuilderPanel } from "./panel";

export default async function SiteBuilderPage() {
  const locale = await getLocale();
  await requireRole(locale, ["admin"]);

  const title =
    locale === "en" ? "Visual editor: look and home page" : "Éditeur visuel : apparence et page d’accueil";
  const lead =
    locale === "en"
      ? "Change colours, text, and the blocks at the top of your site. Save your draft, then publish when you are ready for visitors to see it."
      : "Modifiez les couleurs, les textes et les blocs en haut de votre site. Enregistrez le brouillon, puis publiez quand tout est prêt pour les visiteurs.";

  return (
    <Container className="flex h-[calc(100dvh-3.5rem)] max-w-none flex-col overflow-hidden px-2 pb-0 pt-0 sm:px-3 lg:px-4">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <SiteBuilderPanel pageTitle={title} pageLead={lead} />
      </div>
    </Container>
  );
}
