import { getLocale } from "next-intl/server";

import { requireRole } from "@/server/auth/guards";
import { Container } from "@/ui/components/Container";

import { NotificationsAdminPanel } from "./panel";

export default async function AdminNotificationsPage() {
  const locale = await getLocale();
  await requireRole(locale, ["admin"]);
  const title = locale === "en" ? "Notifications" : "Notifications clients";
  const lead =
    locale === "en"
      ? "Edit email and SMS templates, then send pending messages when needed."
      : "Modifie les modèles de courriel et de SMS, puis lance les envois en attente si besoin.";

  return (
    <Container className="py-8 sm:py-10">
      <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm text-foreground/80">{lead}</p>
      <NotificationsAdminPanel />
    </Container>
  );
}
