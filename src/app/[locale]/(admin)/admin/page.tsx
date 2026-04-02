import { getLocale } from "next-intl/server";
import Link from "next/link";

import type { AppLocale } from "@/i18n/routing";
import { requireRole } from "@/server/auth/guards";
import { getDb } from "@/server/db";
import { Booking } from "@/server/db/models/Booking";
import { NotificationJob } from "@/server/db/models/NotificationJob";
import { Payment } from "@/server/db/models/Payment";
import { QuoteRequest } from "@/server/db/models/QuoteRequest";
import { Container } from "@/ui/components/Container";

function copy(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
}

export default async function AdminIndexPage() {
  const localeRaw = await getLocale();
  const locale = localeRaw as AppLocale;
  const { roles } = await requireRole(locale, ["admin", "staff"]);
  const isAdmin = roles.includes("admin");

  getDb();
  const [bookings, quotes, paidPayments, pendingNotifications] = await Promise.all([
    Booking.count(),
    QuoteRequest.count(),
    isAdmin ? Payment.count({ where: { status: "paid" } }) : Promise.resolve(0),
    isAdmin ? NotificationJob.count({ where: { status: "pending" } }) : Promise.resolve(0),
  ]);

  const kpisAll: Array<{ labelFr: string; labelEn: string; value: string; adminOnly?: true }> = [
    {
      labelFr: "Rendez-vous (total)",
      labelEn: "Appointments (total)",
      value: bookings.toString(),
    },
    {
      labelFr: "Demandes de soumission",
      labelEn: "Quote requests",
      value: quotes.toString(),
    },
    {
      labelFr: "Paiements reçus",
      labelEn: "Payments received",
      value: paidPayments.toString(),
      adminOnly: true,
    },
    {
      labelFr: "Notifications à envoyer",
      labelEn: "Notifications queued",
      value: pendingNotifications.toString(),
      adminOnly: true,
    },
  ];

  const kpis = kpisAll.filter((card) => isAdmin || !card.adminOnly);

  const quickLinksAll: Array<{
    href: string;
    labelFr: string;
    labelEn: string;
    adminOnly?: true;
  }> = [
    {
      href: `/${locale}/admin/bookings`,
      labelFr: "Gérer les rendez-vous",
      labelEn: "Manage appointments",
    },
    {
      href: `/${locale}/admin/quotes`,
      labelFr: "Traiter les soumissions",
      labelEn: "Handle quote requests",
    },
    {
      href: `/${locale}/admin/my-bookings`,
      labelFr: "Mes interventions",
      labelEn: "My assigned jobs",
    },
    {
      href: `/${locale}/admin/catalog`,
      labelFr: "Catalogue et tarifs",
      labelEn: "Catalog and pricing",
      adminOnly: true,
    },
    {
      href: `/${locale}/admin/content`,
      labelFr: "Coordonnées et pied de page",
      labelEn: "Contact info and footer",
      adminOnly: true,
    },
    {
      href: `/${locale}/admin/notifications`,
      labelFr: "Modèles de messages",
      labelEn: "Message templates",
      adminOnly: true,
    },
    {
      href: `/${locale}/admin/payments`,
      labelFr: "Paiements clients",
      labelEn: "Customer payments",
      adminOnly: true,
    },
  ];

  const quickLinks = quickLinksAll.filter((item) => isAdmin || !item.adminOnly);

  return (
    <Container className="py-8 sm:py-10">
      <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
        {copy(locale, "Tableau de bord", "Dashboard")}
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-foreground/80">
        {isAdmin
          ? copy(
              locale,
              "Vue d’ensemble : rendez-vous, soumissions, paiements et messages à traiter.",
              "Overview of appointments, quotes, payments, and messages that need attention.",
            )
          : copy(
              locale,
              "Accès terrain : rendez-vous, soumissions et interventions qui te sont assignées.",
              "Field view: appointments, quote requests, and jobs assigned to you.",
            )}
      </p>

      <div
        className={`mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 ${
          isAdmin ? "lg:grid-cols-4" : "lg:grid-cols-2"
        }`}
      >
        {kpis.map((card) => (
          <div
            key={card.labelEn}
            className="rounded-2xl border border-foreground/10 bg-background p-4 shadow-sm sm:min-h-[5.5rem]"
          >
            <div className="text-sm font-medium leading-snug text-foreground/75">
              {copy(locale, card.labelFr, card.labelEn)}
            </div>
            <div className="mt-2 text-2xl font-semibold tabular-nums text-foreground">{card.value}</div>
          </div>
        ))}
      </div>

      <h2 className="mt-10 text-sm font-semibold uppercase tracking-wide text-foreground/70">
        {copy(locale, "Accès rapide", "Quick access")}
      </h2>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {quickLinks.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex min-h-12 items-center rounded-xl border border-foreground/10 px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-foreground/5 active:bg-foreground/10"
          >
            {copy(locale, item.labelFr, item.labelEn)}
          </Link>
        ))}
      </div>
    </Container>
  );
}
