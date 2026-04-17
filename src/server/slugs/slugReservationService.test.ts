import { describe, expect, it, vi, beforeEach } from "vitest";

const { createMock, findOneMock, destroyMock } = vi.hoisted(() => {
  const createMock = vi.fn();
  const findOneMock = vi.fn();
  const destroyMock = vi.fn();
  return { createMock, findOneMock, destroyMock };
});

vi.mock("@/server/db/models/SlugReservation", () => ({
  SlugReservation: {
    create: createMock,
    findOne: findOneMock,
    destroy: destroyMock,
  },
}));

import {
  claimReservedSlug,
  cleanupExpiredSlugReservations,
  normalizeSlugCandidate,
  reserveUniqueSlug,
} from "./slugReservationService";

describe("slugReservationService", () => {
  beforeEach(() => {
    createMock.mockReset();
    findOneMock.mockReset();
    destroyMock.mockReset();
  });

  it("normalizes slug candidates", () => {
    expect(normalizeSlugCandidate("  Ouverture de piscine  ")).toBe("ouverture-de-piscine");
    expect(normalizeSlugCandidate("À")).toBe("");
    expect(normalizeSlugCandidate("Pool__opening")).toBe("pool-opening");
  });

  it("reserves the base slug when free", async () => {
    createMock.mockResolvedValueOnce({ id: "r1" });
    const out = await reserveUniqueSlug({
      scope: "service_offering",
      baseSlug: "Ouverture de piscine",
      reservedByUserId: "u1",
    });
    expect(out).toEqual({ ok: true, slug: "ouverture-de-piscine" });
    expect(createMock).toHaveBeenCalledTimes(1);
  });

  it("reserves with suffix on unique violation", async () => {
    const uniqueErr = Object.assign(new Error("unique"), { name: "SequelizeUniqueConstraintError" });
    createMock.mockRejectedValueOnce(uniqueErr).mockResolvedValueOnce({ id: "r2" });

    const out = await reserveUniqueSlug({
      scope: "service_offering",
      baseSlug: "pool-opening",
      reservedByUserId: "u1",
    });
    expect(out).toEqual({ ok: true, slug: "pool-opening-2" });
    expect(createMock).toHaveBeenCalledTimes(2);
  });

  it("claims directly when no reservation exists", async () => {
    findOneMock.mockResolvedValueOnce(null);
    createMock.mockResolvedValueOnce({ id: "c1" });
    const out = await claimReservedSlug({
      scope: "service_offering",
      slug: "pool-opening",
      reservedByUserId: "u1",
      entityType: "service_offering",
      entityId: "o1",
    });
    expect(out).toEqual({ ok: true, slug: "pool-opening" });
  });

  it("returns slug_taken when direct claim hits unique violation", async () => {
    const uniqueErr = Object.assign(new Error("unique"), { name: "SequelizeUniqueConstraintError" });
    findOneMock.mockResolvedValueOnce(null);
    createMock.mockRejectedValueOnce(uniqueErr);
    const out = await claimReservedSlug({
      scope: "service_offering",
      slug: "pool-opening",
      reservedByUserId: "u1",
      entityType: "service_offering",
      entityId: "o1",
    });
    expect(out).toEqual({ ok: false, error: "slug_taken" });
  });

  it("rejects claiming a reservation owned by another user", async () => {
    findOneMock.mockResolvedValueOnce({
      status: "reserved",
      reservedByUserId: "u2",
      expiresAt: new Date(Date.now() + 60_000),
    });
    const out = await claimReservedSlug({
      scope: "service_offering",
      slug: "pool-opening",
      reservedByUserId: "u1",
      entityType: "service_offering",
      entityId: "o1",
    });
    expect(out).toEqual({ ok: false, error: "forbidden" });
  });

  it("rejects expired reservations", async () => {
    findOneMock.mockResolvedValueOnce({
      status: "reserved",
      reservedByUserId: "u1",
      expiresAt: new Date(Date.now() - 1),
    });
    const out = await claimReservedSlug({
      scope: "service_offering",
      slug: "pool-opening",
      reservedByUserId: "u1",
      entityType: "service_offering",
      entityId: "o1",
    });
    expect(out).toEqual({ ok: false, error: "expired" });
  });

  it("deletes expired reserved rows", async () => {
    destroyMock.mockResolvedValueOnce(3);
    const n = await cleanupExpiredSlugReservations({});
    expect(n).toBe(3);
  });
});

