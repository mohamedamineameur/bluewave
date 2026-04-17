import { Op, Transaction } from "sequelize";

import { SlugReservation, type SlugScope } from "@/server/db/models/SlugReservation";

function isUniqueViolation(err: unknown): boolean {
  return (
    err instanceof Error &&
    "name" in err &&
    (err as { name?: string }).name === "SequelizeUniqueConstraintError"
  );
}

export function normalizeSlugCandidate(raw: string): string {
  const s = raw
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  return s.length >= 2 ? s : "";
}

export async function reserveUniqueSlug(params: {
  scope: SlugScope;
  baseSlug: string;
  reservedByUserId: string;
  ttlMs?: number;
  transaction?: Transaction;
}): Promise<{ ok: true; slug: string } | { ok: false; error: "invalid_slug" | "no_capacity" }> {
  const ttlMs = params.ttlMs ?? 15 * 60_000;
  const normalized = normalizeSlugCandidate(params.baseSlug);
  if (!normalized) return { ok: false, error: "invalid_slug" };

  const now = Date.now();
  const expiresAt = new Date(now + ttlMs);

  // Try normalized, then normalized-2.. until we can reserve a unique slug.
  for (let n = 1; n <= 200; n += 1) {
    const suffix = n === 1 ? "" : `-${n}`;
    const candidate = (normalized.slice(0, Math.max(0, 80 - suffix.length)) + suffix).slice(0, 80);
    try {
      await SlugReservation.create(
        {
          scope: params.scope,
          slug: candidate,
          status: "reserved",
          reservedByUserId: params.reservedByUserId,
          expiresAt,
          entityType: null,
          entityId: null,
        },
        { transaction: params.transaction },
      );
      return { ok: true, slug: candidate };
    } catch (err) {
      if (isUniqueViolation(err)) continue;
      throw err;
    }
  }

  return { ok: false, error: "no_capacity" };
}

export async function claimReservedSlug(params: {
  scope: SlugScope;
  slug: string;
  reservedByUserId: string;
  entityType: string;
  entityId: string;
  transaction?: Transaction;
}): Promise<
  | { ok: true; slug: string }
  | { ok: false; error: "not_reserved" | "expired" | "forbidden" | "slug_taken" }
> {
  const normalized = normalizeSlugCandidate(params.slug);
  if (!normalized) return { ok: false, error: "not_reserved" };

  const existing = await SlugReservation.findOne({
    where: { scope: params.scope, slug: normalized },
    transaction: params.transaction,
    lock: params.transaction ? params.transaction.LOCK.UPDATE : undefined,
  });

  if (!existing) {
    // Claim directly (no prior reservation). If unique constraint fails due to a concurrent insert, return slug_taken.
    try {
      await SlugReservation.create(
        {
          scope: params.scope,
          slug: normalized,
          status: "claimed",
          reservedByUserId: null,
          expiresAt: null,
          entityType: params.entityType,
          entityId: params.entityId,
        },
        { transaction: params.transaction },
      );
      return { ok: true, slug: normalized };
    } catch (err) {
      if (isUniqueViolation(err)) return { ok: false, error: "slug_taken" };
      throw err;
    }
  }

  if (existing.status === "claimed") return { ok: false, error: "slug_taken" };

  if (existing.reservedByUserId !== params.reservedByUserId) return { ok: false, error: "forbidden" };

  if (existing.expiresAt && existing.expiresAt.getTime() <= Date.now()) {
    return { ok: false, error: "expired" };
  }

  existing.status = "claimed";
  existing.expiresAt = null;
  existing.entityType = params.entityType;
  existing.entityId = params.entityId;
  await existing.save({ transaction: params.transaction });

  return { ok: true, slug: normalized };
}

export async function cleanupExpiredSlugReservations(params: {
  scope?: SlugScope;
  transaction?: Transaction;
}): Promise<number> {
  const where: Record<string, unknown> = {
    status: "reserved",
    expiresAt: { [Op.lte]: new Date() },
  };
  if (params.scope) where.scope = params.scope;
  return await SlugReservation.destroy({ where, transaction: params.transaction });
}

