import type { AppLocale } from "@/i18n/routing";

export const BOOKING_STATUS_OPTIONS = [
  "requested",
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
  "no_show",
] as const;

export type BookingStatus = (typeof BOOKING_STATUS_OPTIONS)[number];

export type BookingAdminDetail = {
  userId: string;
  addressId: string;
  addressLabel: string | null;
  addressLine1: string;
  addressLine2: string | null;
  addressCity: string;
  addressRegion: string;
  addressPostalCode: string;
  addressCountry: string;
  notesClient: string | null;
  notesInternal: string | null;
  createdAtIso: string;
  updatedAtIso: string;
  clientUserId: string;
  clientFirstName: string | null;
  clientLastName: string | null;
  clientEmail: string;
  serviceSlug: string;
  serviceCategoryId: string;
  serviceCategoryKey: string;
  serviceCategoryTitleFr: string;
  serviceCategoryTitleEn: string;
  serviceTitleFr: string;
  serviceTitleEn: string;
  serviceDescriptionFr: string | null;
  serviceDescriptionEn: string | null;
  serviceBaseDurationMin: number;
  serviceBasePriceCents: number;
  serviceCurrency: string;
  serviceIsActive: boolean;
  assignedStaffName: string | null;
};

export type BookingRow = {
  id: string;
  publicRef: string;
  status: BookingStatus;
  scheduledStartIso: string;
  scheduledEndIso: string;
  assignedStaffUserId: string | null;
  serviceOfferingId: string;
  serviceTitle: string;
  clientName: string;
  clientEmail: string;
  locationSummary: string;
  notesClientPreview: string | null;
  notesClientSearchable: string;
  detail: BookingAdminDetail;
};

export type BookingsFilterCriteria = {
  searchRaw: string;
  status: BookingStatus | "all";
  technician: "all" | "unassigned" | string;
  serviceOfferingId: "all" | string;
  dateFrom: string | null;
  dateTo: string | null;
};

function statusSearchHaystack(status: BookingStatus, locale: AppLocale): string {
  const labels: Record<BookingStatus, [string, string]> = {
    requested: ["Demande reçue", "Request received"],
    confirmed: ["Confirmé", "Confirmed"],
    in_progress: ["En cours", "In progress"],
    completed: ["Terminé", "Completed"],
    cancelled: ["Annulé", "Cancelled"],
    no_show: ["Absent (pas venu)", "No-show"],
  };
  const [fr, en] = labels[status];
  return `${fr} ${en}`.toLowerCase();
}

function dayStartLocal(yyyyMmDd: string): Date {
  const [y, m, d] = yyyyMmDd.split("-").map((n) => Number.parseInt(n, 10));
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

function dayEndLocal(yyyyMmDd: string): Date {
  const [y, m, d] = yyyyMmDd.split("-").map((n) => Number.parseInt(n, 10));
  return new Date(y, m - 1, d, 23, 59, 59, 999);
}

export function getEffectiveStaffUserId(row: BookingRow, staffOverrides: Record<string, string>): string {
  if (Object.prototype.hasOwnProperty.call(staffOverrides, row.id)) {
    return staffOverrides[row.id] ?? "";
  }
  return row.assignedStaffUserId ?? "";
}

export function filterBookings(
  rows: BookingRow[],
  criteria: BookingsFilterCriteria,
  locale: AppLocale,
  staffOverrides: Record<string, string>,
): BookingRow[] {
  const q = criteria.searchRaw.trim().toLowerCase();

  return rows.filter((row) => {
    if (criteria.status !== "all" && row.status !== criteria.status) return false;

    if (criteria.serviceOfferingId !== "all" && row.serviceOfferingId !== criteria.serviceOfferingId) {
      return false;
    }

    const effectiveStaff = getEffectiveStaffUserId(row, staffOverrides);
    if (criteria.technician === "unassigned") {
      if (effectiveStaff.length > 0) return false;
    } else if (criteria.technician !== "all" && effectiveStaff !== criteria.technician) {
      return false;
    }

    const start = new Date(row.scheduledStartIso);
    if (criteria.dateFrom) {
      if (Number.isNaN(start.getTime()) || start < dayStartLocal(criteria.dateFrom)) return false;
    }
    if (criteria.dateTo) {
      if (Number.isNaN(start.getTime()) || start > dayEndLocal(criteria.dateTo)) return false;
    }

    if (q.length > 0) {
      const statusBits = statusSearchHaystack(row.status, locale);
      const d = row.detail;
      const hay = [
        row.publicRef,
        row.clientName,
        row.clientEmail,
        row.serviceTitle,
        row.locationSummary,
        row.notesClientPreview ?? "",
        row.notesClientSearchable,
        statusBits,
        d.notesInternal ?? "",
        d.notesClient ?? "",
        d.addressLine1,
        d.addressLine2 ?? "",
        d.addressPostalCode,
        d.serviceSlug,
        d.serviceTitleFr,
        d.serviceTitleEn,
        d.serviceCategoryKey,
        d.serviceCategoryTitleFr,
        d.serviceCategoryTitleEn,
        d.assignedStaffName ?? "",
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}

export function uniqueServiceOptions(rows: BookingRow[], locale: AppLocale): Array<{ id: string; title: string }> {
  const map = new Map<string, string>();
  for (const row of rows) {
    if (!map.has(row.serviceOfferingId)) map.set(row.serviceOfferingId, row.serviceTitle);
  }
  const collator = locale === "fr" ? "fr" : "en";
  return [...map.entries()]
    .map(([id, title]) => ({ id, title }))
    .sort((a, b) => a.title.localeCompare(b.title, collator));
}
