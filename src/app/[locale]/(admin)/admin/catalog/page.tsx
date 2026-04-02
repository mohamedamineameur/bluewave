import { getLocale } from "next-intl/server";

import { requireRole } from "@/server/auth/guards";
import { Container } from "@/ui/components/Container";

import { CatalogAdminPanel } from "./panel";

export default async function AdminCatalogPage() {
  const locale = await getLocale();
  await requireRole(locale, ["admin"]);
  const title = locale === "en" ? "Catalog and pricing" : "Catalogue et tarifs";
  const lead =
    locale === "en"
      ? "Manage the services shown on the public site: duration and prices in CAD."
      : "Gère les prestations affichées sur le site : durées et tarifs en dollars canadiens.";

  return (
    <Container className="py-8 sm:py-10">
      <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm text-foreground/80">{lead}</p>
      <CatalogAdminPanel />
    </Container>
  );
}
