import { getLocale } from "next-intl/server";
import { Op } from "sequelize";

import { getDb } from "@/server/db";
import { QuoteRequest } from "@/server/db/models/QuoteRequest";
import { Role } from "@/server/db/models/Role";
import { User } from "@/server/db/models/User";
import { requireRole } from "@/server/auth/guards";
import type { AppLocale } from "@/i18n/routing";
import { Container } from "@/ui/components/Container";
import { quoteCategoryLabel } from "./quoteAdminTypes";
import { QuotesActions } from "./QuotesActions";

export default async function AdminQuotesPage() {
  const locale = await getLocale();
  await requireRole(locale, ["admin", "staff"]);

  getDb();
  const [quotes, staffUsers] = await Promise.all([
    QuoteRequest.findAll({ order: [["createdAt", "DESC"]], limit: 200 }),
    User.findAll({
      include: [{ model: Role, as: "roles", where: { key: { [Op.in]: ["admin", "staff"] } } }],
      order: [["createdAt", "ASC"]],
      limit: 200,
    }),
  ]);

  const staffNameById = new Map(
    staffUsers.map((user) => {
      const label = [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || user.email;
      return [user.id, label] as const;
    }),
  );

  const pageTitle = locale === "en" ? "Quote requests" : "Soumissions";

  return (
    <Container className="py-8 sm:py-10">
      <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{pageTitle}</h1>
      <QuotesActions
        quotes={quotes.map((q) => {
          const assignedId = q.assignedStaffUserId;
          return {
            id: q.id,
            publicRef: q.publicRef,
            name: q.name,
            email: q.email,
            categoryLabel: quoteCategoryLabel(locale as AppLocale, q.category),
            status: q.status,
            createdAt: q.createdAt.toISOString(),
            assignedStaffUserId: assignedId,
            internalNotes: q.internalNotes,
            detail: {
              phone: q.phone,
              description: q.description,
              address: q.address,
              preferredDates: q.preferredDates,
              requestLocale: q.locale,
              createdAtIso: q.createdAt.toISOString(),
              updatedAtIso: q.updatedAt.toISOString(),
              categoryKey: q.category,
              assignedStaffName: assignedId ? (staffNameById.get(assignedId) ?? null) : null,
            },
          };
        })}
        staff={staffUsers.map((user) => ({
          id: user.id,
          fullName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
        }))}
      />
    </Container>
  );
}

