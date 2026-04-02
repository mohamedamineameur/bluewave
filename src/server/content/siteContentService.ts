import { FooterColumn } from "@/server/db/models/FooterColumn";
import { FooterLink } from "@/server/db/models/FooterLink";
import { getDb } from "@/server/db";
import { SiteSetting } from "@/server/db/models/SiteSetting";

export type ThemeTokens = {
  primary?: string;
  background?: string;
  surface?: string;
  foreground?: string;
};

export type HomeHeroOverrides = {
  titleFr?: string;
  titleEn?: string;
  subtitleFr?: string;
  subtitleEn?: string;
  imagePath?: string;
};

export async function getSiteContactSettings() {
  getDb();
  const rows = await SiteSetting.findAll();
  const map = new Map(rows.map((row) => [row.key, row.value]));

  return {
    phone: (map.get("contact.phone") as { value?: string } | undefined)?.value ?? "+1-819-555-0123",
    email: (map.get("contact.email") as { value?: string } | undefined)?.value ?? "contact@bluewave.ca",
    addresses:
      (map.get("contact.addresses") as { items?: Array<{ label: string; line1: string }> } | undefined)?.items ??
      [],
    footerBottom:
      (map.get("footer.bottomText") as { fr?: string; en?: string } | undefined) ?? {
        fr: "Gatineau · Ottawa",
        en: "Gatineau · Ottawa",
      },
  };
}

export async function getThemeTokens(): Promise<ThemeTokens> {
  getDb();
  const row = await SiteSetting.findOne({ where: { key: "theme.tokens" } });
  const raw = (row?.value ?? {}) as Record<string, unknown>;
  const out: ThemeTokens = {};
  const hex = /^#[0-9a-fA-F]{6}$/;
  for (const key of ["primary", "background", "surface", "foreground"] as const) {
    const val = raw[key];
    if (typeof val === "string" && hex.test(val)) out[key] = val;
  }
  return out;
}

export async function getHomeHeroOverrides(): Promise<HomeHeroOverrides> {
  getDb();
  const row = await SiteSetting.findOne({ where: { key: "home.hero" } });
  const raw = (row?.value ?? {}) as Record<string, unknown>;
  const out: HomeHeroOverrides = {};
  const s = (k: keyof HomeHeroOverrides, max: number) => {
    const val = raw[k as string];
    if (typeof val === "string") {
      const t = val.trim();
      if (t.length > 0 && t.length <= max) out[k] = t;
    }
  };
  s("titleFr", 400);
  s("titleEn", 400);
  s("subtitleFr", 4000);
  s("subtitleEn", 4000);
  const img = raw.imagePath;
  if (typeof img === "string" && img.startsWith("/") && !img.includes("..") && img.length <= 240) {
    out.imagePath = img;
  }
  return out;
}

export async function getFooterStructure() {
  getDb();
  const [columns, links] = await Promise.all([
    FooterColumn.findAll({ where: { isActive: true }, order: [["position", "ASC"]], limit: 20 }),
    FooterLink.findAll({ where: { isActive: true }, order: [["position", "ASC"]], limit: 200 }),
  ]);
  const linksByColumn = new Map<string, FooterLink[]>();
  for (const link of links) {
    const list = linksByColumn.get(link.footerColumnId) ?? [];
    list.push(link);
    linksByColumn.set(link.footerColumnId, list);
  }

  return columns.map((column) => ({
    id: column.id,
    titleFr: column.titleFr,
    titleEn: column.titleEn,
    links: (linksByColumn.get(column.id) ?? []).map((link) => ({
      id: link.id,
      labelFr: link.labelFr,
      labelEn: link.labelEn,
      href: link.href,
      isExternal: link.isExternal,
    })),
  }));
}

