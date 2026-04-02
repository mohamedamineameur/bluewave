import { getLocale } from "next-intl/server";
import { Op } from "sequelize";

import { getDb } from "@/server/db";
import { Address } from "@/server/db/models/Address";
import { Booking } from "@/server/db/models/Booking";
import { Role } from "@/server/db/models/Role";
import { ServiceCategory } from "@/server/db/models/ServiceCategory";
import { ServiceOffering } from "@/server/db/models/ServiceOffering";
import { TechnicianAssignment } from "@/server/db/models/TechnicianAssignment";
import { User } from "@/server/db/models/User";
import { requireRole } from "@/server/auth/guards";
import { BookingsActions } from "./BookingsActions";

function pickIncluded<T extends Record<string, unknown>>(plain: Record<string, unknown>, keys: string[]): T | null {
  for (const k of keys) {
    const v = plain[k];
    if (v != null && typeof v === "object" && !Array.isArray(v)) return v as T;
  }
  return null;
}

export default async function AdminBookingsPage() {
  const locale = await getLocale();
  const { roles } = await requireRole(locale, ["admin", "staff"]);

  getDb();
  const [bookings, staffUsers] = await Promise.all([
    Booking.findAll({
      order: [["scheduledStart", "DESC"]],
      limit: 200,
      include: [
        { model: User, required: true },
        { model: ServiceOffering, required: true, include: [{ model: ServiceCategory, required: true }] },
        { model: Address, required: true },
      ],
    }),
    User.findAll({
      include: [{ model: Role, as: "roles", where: { key: { [Op.in]: ["admin", "staff"] } } }],
      order: [["createdAt", "ASC"]],
      limit: 200,
    }),
  ]);

  const bookingIds = bookings.map((b) => b.id);
  const assignmentByBookingId = new Map<string, string>();
  if (bookingIds.length > 0) {
    const assignmentRows = await TechnicianAssignment.findAll({
      where: { bookingId: bookingIds },
      order: [["assignedAt", "DESC"]],
    });
    for (const row of assignmentRows) {
      if (!assignmentByBookingId.has(row.bookingId)) {
        assignmentByBookingId.set(row.bookingId, row.staffUserId);
      }
    }
  }

  const staffNameById = new Map(
    staffUsers.map((user) => {
      const label = [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || user.email;
      return [user.id, label] as const;
    }),
  );

  const bookingRows = bookings.map((booking) => {
    const plain = booking.get({ plain: true }) as Record<string, unknown>;
    const client = pickIncluded<{
      id: string;
      firstName: string | null;
      lastName: string | null;
      email: string;
    }>(plain, ["user", "User"]);
    const offeringModel = pickIncluded<{
      id: string;
      categoryId: string;
      slug: string;
      titleFr: string;
      titleEn: string;
      descriptionFr: string | null;
      descriptionEn: string | null;
      baseDurationMin: number;
      basePriceCents: number;
      currency: string;
      isActive: boolean;
    }>(plain, ["serviceOffering", "ServiceOffering"]);
    const categoryModel = offeringModel
      ? pickIncluded<{
          id: string;
          key: string;
          titleFr: string;
          titleEn: string;
        }>(
          offeringModel as unknown as Record<string, unknown>,
          ["serviceCategory", "ServiceCategory"],
        )
      : null;
    const address = pickIncluded<{
      id: string;
      label: string | null;
      line1: string;
      line2: string | null;
      city: string;
      region: string;
      postalCode: string;
      country: string;
    }>(plain, ["address", "Address"]);

    const clientName =
      [client?.firstName, client?.lastName].filter(Boolean).join(" ").trim() || client?.email || "";
    const serviceTitle =
      locale === "en" ? (offeringModel?.titleEn ?? "") : (offeringModel?.titleFr ?? offeringModel?.titleEn ?? "");
    const locationSummary = address ? `${address.city}, ${address.region}` : "";
    const nc = booking.notesClient?.trim();
    const notesClientPreview =
      nc && nc.length > 0 ? (nc.length <= 120 ? nc : `${nc.slice(0, 120)}…`) : null;
    const notesClientSearchable = booking.notesClient ?? "";
    const assignedId = assignmentByBookingId.get(booking.id) ?? null;

    return {
      id: booking.id,
      publicRef: booking.publicRef,
      status: booking.status,
      scheduledStartIso: booking.scheduledStart.toISOString(),
      scheduledEndIso: booking.scheduledEnd.toISOString(),
      assignedStaffUserId: assignedId,
      serviceOfferingId: offeringModel?.id ?? booking.serviceOfferingId,
      serviceTitle,
      clientName,
      clientEmail: client?.email ?? "",
      locationSummary,
      notesClientPreview,
      notesClientSearchable,
      detail: {
        userId: booking.userId,
        addressId: address?.id ?? booking.addressId,
        addressLabel: address?.label ?? null,
        addressLine1: address?.line1 ?? "",
        addressLine2: address?.line2 ?? null,
        addressCity: address?.city ?? "",
        addressRegion: address?.region ?? "",
        addressPostalCode: address?.postalCode ?? "",
        addressCountry: address?.country ?? "",
        notesClient: booking.notesClient ?? null,
        notesInternal: booking.notesInternal ?? null,
        createdAtIso: booking.createdAt?.toISOString() ?? "",
        updatedAtIso: booking.updatedAt?.toISOString() ?? "",
        clientUserId: client?.id ?? booking.userId,
        clientFirstName: client?.firstName ?? null,
        clientLastName: client?.lastName ?? null,
        clientEmail: client?.email ?? "",
        serviceSlug: offeringModel?.slug ?? "",
        serviceCategoryId: categoryModel?.id ?? offeringModel?.categoryId ?? "",
        serviceCategoryKey: categoryModel?.key ?? "",
        serviceCategoryTitleFr: categoryModel?.titleFr ?? "",
        serviceCategoryTitleEn: categoryModel?.titleEn ?? "",
        serviceTitleFr: offeringModel?.titleFr ?? "",
        serviceTitleEn: offeringModel?.titleEn ?? "",
        serviceDescriptionFr: offeringModel?.descriptionFr ?? null,
        serviceDescriptionEn: offeringModel?.descriptionEn ?? null,
        serviceBaseDurationMin: offeringModel?.baseDurationMin ?? 0,
        serviceBasePriceCents: offeringModel?.basePriceCents ?? 0,
        serviceCurrency: offeringModel?.currency ?? "CAD",
        serviceIsActive: offeringModel?.isActive ?? false,
        assignedStaffName: assignedId ? (staffNameById.get(assignedId) ?? null) : null,
      },
    };
  });

  const pageTitle = locale === "en" ? "Appointments" : "Rendez-vous";

  return (
    <div className="mx-auto box-border w-[90vw] max-w-[90vw] px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{pageTitle}</h1>
      <BookingsActions
        bookings={bookingRows}
        staff={staffUsers.map((user) => ({
          id: user.id,
          fullName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
        }))}
        canTriggerNotifications={roles.includes("admin")}
      />
    </div>
  );
}

