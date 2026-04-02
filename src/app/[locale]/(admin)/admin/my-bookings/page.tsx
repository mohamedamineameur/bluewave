import { getLocale } from "next-intl/server";

import type { AppLocale } from "@/i18n/routing";
import { requireRole } from "@/server/auth/guards";
import { getDb } from "@/server/db";
import { listBookingsForStaff } from "@/server/modules/staff/staffService";
import { Container } from "@/ui/components/Container";

import { StaffMyBookingsPanel } from "./StaffMyBookingsPanel";

export default async function MyBookingsPage() {
  const locale = (await getLocale()) as AppLocale;
  const { user, roles } = await requireRole(locale, ["admin", "staff"]);

  getDb();

  const isAdmin = roles.includes("admin");
  const raw = isAdmin ? [] : await listBookingsForStaff(user.id);
  const items = raw.map((b) => ({
    bookingId: b.bookingId,
    publicRef: b.publicRef,
    status: b.status,
    scheduledStartIso: b.scheduledStart.toISOString(),
    scheduledEndIso: b.scheduledEnd.toISOString(),
  }));

  const title = locale === "en" ? "My assigned jobs" : "Mes interventions";
  const subtitle =
    locale === "en"
      ? "Appointments currently assigned to you."
      : "Les rendez-vous qui te sont assignés en ce moment.";

  return (
    <Container className="py-8 sm:py-10">
      <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm text-foreground/80">{subtitle}</p>
      <StaffMyBookingsPanel items={items} isAdmin={isAdmin} />
    </Container>
  );
}
