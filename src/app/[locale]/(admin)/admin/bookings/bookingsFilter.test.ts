import { describe, expect, it } from "vitest";

import {
  filterBookings,
  getEffectiveStaffUserId,
  type BookingRow,
  type BookingsFilterCriteria,
} from "./bookingsFilter";

const baseDetail = (): BookingRow["detail"] => ({
  userId: "u1",
  addressId: "addr-1",
  addressLabel: null,
  addressLine1: "1 rue Test",
  addressLine2: null,
  addressCity: "Gatineau",
  addressRegion: "QC",
  addressPostalCode: "J8Y1A1",
  addressCountry: "CA",
  notesClient: "Accès arrière",
  notesInternal: null,
  createdAtIso: "2026-01-01T12:00:00.000Z",
  updatedAtIso: "2026-01-02T12:00:00.000Z",
  clientUserId: "u1",
  clientFirstName: "Marie",
  clientLastName: "Dubois",
  clientEmail: "marie@example.com",
  serviceSlug: "nettoyage",
  serviceCategoryId: "cat-1",
  serviceCategoryKey: "pool",
  serviceCategoryTitleFr: "Piscine",
  serviceCategoryTitleEn: "Pool",
  serviceTitleFr: "Nettoyage",
  serviceTitleEn: "Cleaning",
  serviceDescriptionFr: null,
  serviceDescriptionEn: null,
  serviceBaseDurationMin: 60,
  serviceBasePriceCents: 15000,
  serviceCurrency: "CAD",
  serviceIsActive: true,
  assignedStaffName: null,
});

const baseRow = (overrides: Partial<BookingRow>): BookingRow => ({
  id: "b1",
  publicRef: "REF1",
  status: "requested",
  scheduledStartIso: "2026-03-14T18:00:00.000Z",
  scheduledEndIso: "2026-03-14T19:00:00.000Z",
  assignedStaffUserId: null,
  serviceOfferingId: "svc-a",
  serviceTitle: "Nettoyage",
  clientName: "Marie Dubois",
  clientEmail: "marie@example.com",
  locationSummary: "Gatineau, QC",
  notesClientPreview: "Accès arrière",
  notesClientSearchable: "Accès arrière",
  detail: baseDetail(),
  ...overrides,
});

describe("bookingsFilter", () => {
  it("returns all rows when criteria are default", () => {
    const rows = [baseRow({}), baseRow({ id: "b2", publicRef: "REF2" })];
    const criteria: BookingsFilterCriteria = {
      searchRaw: "",
      status: "all",
      technician: "all",
      serviceOfferingId: "all",
      dateFrom: null,
      dateTo: null,
    };
    expect(filterBookings(rows, criteria, "fr", {})).toHaveLength(2);
  });

  it("filters by status", () => {
    const rows = [baseRow({ status: "confirmed" }), baseRow({ id: "b2", status: "cancelled" })];
    const criteria: BookingsFilterCriteria = {
      searchRaw: "",
      status: "confirmed",
      technician: "all",
      serviceOfferingId: "all",
      dateFrom: null,
      dateTo: null,
    };
    expect(filterBookings(rows, criteria, "fr", {}).map((r) => r.id)).toEqual(["b1"]);
  });

  it("filters by serviceOfferingId", () => {
    const rows = [baseRow({ serviceOfferingId: "x" }), baseRow({ id: "b2", serviceOfferingId: "y" })];
    const criteria: BookingsFilterCriteria = {
      searchRaw: "",
      status: "all",
      technician: "all",
      serviceOfferingId: "y",
      dateFrom: null,
      dateTo: null,
    };
    expect(filterBookings(rows, criteria, "fr", {}).map((r) => r.id)).toEqual(["b2"]);
  });

  it("filters unassigned technician", () => {
    const rows = [baseRow({ assignedStaffUserId: "staff-1" }), baseRow({ id: "b2", assignedStaffUserId: null })];
    const criteria: BookingsFilterCriteria = {
      searchRaw: "",
      status: "all",
      technician: "unassigned",
      serviceOfferingId: "all",
      dateFrom: null,
      dateTo: null,
    };
    expect(filterBookings(rows, criteria, "fr", {})).toEqual([rows[1]]);
  });

  it("treats row as unassigned when override clears staff id", () => {
    const rows = [baseRow({ assignedStaffUserId: "staff-1" })];
    const criteria: BookingsFilterCriteria = {
      searchRaw: "",
      status: "all",
      technician: "unassigned",
      serviceOfferingId: "all",
      dateFrom: null,
      dateTo: null,
    };
    expect(filterBookings(rows, criteria, "fr", { b1: "" })).toHaveLength(1);
  });

  it("filters by technician id with overrides", () => {
    const rows = [baseRow({ assignedStaffUserId: "a" })];
    const criteria: BookingsFilterCriteria = {
      searchRaw: "",
      status: "all",
      technician: "b",
      serviceOfferingId: "all",
      dateFrom: null,
      dateTo: null,
    };
    const out = filterBookings(rows, criteria, "fr", { b1: "b" });
    expect(out).toHaveLength(1);
    expect(out[0].id).toBe("b1");
  });

  it("filters by date range using local day boundaries", () => {
    const rows = [
      baseRow({ scheduledStartIso: "2026-03-14T12:00:00.000Z" }),
      baseRow({ id: "b2", scheduledStartIso: "2026-03-20T12:00:00.000Z" }),
    ];
    const criteria: BookingsFilterCriteria = {
      searchRaw: "",
      status: "all",
      technician: "all",
      serviceOfferingId: "all",
      dateFrom: "2026-03-15",
      dateTo: "2026-03-25",
    };
    const out = filterBookings(rows, criteria, "fr", {});
    expect(out).toHaveLength(1);
    expect(out[0].id).toBe("b2");
  });

  it("search matches publicRef substring", () => {
    const rows = [baseRow({ publicRef: "EE479412D7" })];
    const criteria: BookingsFilterCriteria = {
      searchRaw: "ee479",
      status: "all",
      technician: "all",
      serviceOfferingId: "all",
      dateFrom: null,
      dateTo: null,
    };
    expect(filterBookings(rows, criteria, "fr", {})).toHaveLength(1);
  });

  it("search matches localized status label", () => {
    const rows = [baseRow({ status: "no_show" })];
    const criteria: BookingsFilterCriteria = {
      searchRaw: "no-show",
      status: "all",
      technician: "all",
      serviceOfferingId: "all",
      dateFrom: null,
      dateTo: null,
    };
    expect(filterBookings(rows, criteria, "en", {})).toHaveLength(1);
  });

  it("getEffectiveStaffUserId reads override then assigned", () => {
    const row = baseRow({ assignedStaffUserId: "x" });
    expect(getEffectiveStaffUserId(row, {})).toBe("x");
    expect(getEffectiveStaffUserId(row, { b1: "y" })).toBe("y");
    expect(getEffectiveStaffUserId(row, { b1: "" })).toBe("");
  });
});
