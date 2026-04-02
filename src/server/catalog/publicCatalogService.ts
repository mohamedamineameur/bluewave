import { getDb } from "@/server/db";
import { ServiceCategory } from "@/server/db/models/ServiceCategory";
import { ServiceOffering } from "@/server/db/models/ServiceOffering";

import type { AppLocale } from "@/i18n/routing";

export type PublicCatalogOffering = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  baseDurationMin: number;
  basePriceCents: number;
  currency: string;
  categoryKey: "pool" | "handyman";
  categoryTitle: string;
};

export type PublicCatalogGroup = {
  categoryKey: "pool" | "handyman";
  categoryTitle: string;
  offerings: PublicCatalogOffering[];
};

function pickTitle(
  locale: AppLocale,
  row: { titleFr: string; titleEn: string },
): string {
  return locale === "fr" ? row.titleFr : row.titleEn;
}

function pickDescription(
  locale: AppLocale,
  row: { descriptionFr: string | null; descriptionEn: string | null },
): string | null {
  return locale === "fr" ? row.descriptionFr : row.descriptionEn;
}

export async function getPublicCatalog(locale: AppLocale): Promise<PublicCatalogGroup[]> {
  getDb();
  const rows = (await ServiceOffering.findAll({
    where: { isActive: true },
    include: [{ model: ServiceCategory, required: true }],
    order: [
      [ServiceCategory, "key", "ASC"],
      ["basePriceCents", "ASC"],
    ],
  })) as Array<ServiceOffering & { ServiceCategory: ServiceCategory }>;

  const pool: PublicCatalogOffering[] = [];
  const handyman: PublicCatalogOffering[] = [];

  for (const row of rows) {
    const category = row.ServiceCategory;
    if (!category) continue;

    const offering: PublicCatalogOffering = {
      id: row.id,
      slug: row.slug,
      title: pickTitle(locale, row),
      description: pickDescription(locale, row),
      baseDurationMin: row.baseDurationMin,
      basePriceCents: row.basePriceCents,
      currency: row.currency,
      categoryKey: category.key,
      categoryTitle: pickTitle(locale, category),
    };

    if (category.key === "pool") {
      pool.push(offering);
    } else {
      handyman.push(offering);
    }
  }

  const groups: PublicCatalogGroup[] = [];
  if (pool.length > 0) {
    groups.push({
      categoryKey: "pool",
      categoryTitle: pool[0]?.categoryTitle ?? (locale === "fr" ? "Piscines" : "Pools"),
      offerings: pool,
    });
  }
  if (handyman.length > 0) {
    groups.push({
      categoryKey: "handyman",
      categoryTitle:
        handyman[0]?.categoryTitle ?? (locale === "fr" ? "Homme à tout faire" : "Handyman"),
      offerings: handyman,
    });
  }

  return groups;
}
