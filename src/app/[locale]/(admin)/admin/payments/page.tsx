import { getLocale } from "next-intl/server";

import { requireRole } from "@/server/auth/guards";
import { Container } from "@/ui/components/Container";

import { PaymentsAdminPanel } from "./panel";

export default async function AdminPaymentsPage() {
  const locale = await getLocale();
  await requireRole(locale, ["admin"]);
  const title = locale === "en" ? "Payments" : "Paiements";
  const lead =
    locale === "en"
      ? "Review client payments and record refunds when needed."
      : "Consulte les paiements clients et enregistre un remboursement si nécessaire.";

  return (
    <Container className="py-8 sm:py-10">
      <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm text-foreground/80">{lead}</p>
      <PaymentsAdminPanel />
    </Container>
  );
}
