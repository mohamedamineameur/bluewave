import type { CmsBlock } from "@/server/cms/cmsBlocks";
import { getDb } from "@/server/db";
import { CmsPage } from "@/server/db/models/CmsPage";
import { ServiceCategory } from "@/server/db/models/ServiceCategory";
import { ServiceOffering } from "@/server/db/models/ServiceOffering";
import { getFooterStructure, getSiteContactSettings } from "@/server/content/siteContentService";

import type { KnowledgeChunkRecord } from "./knowledgeTypes";

export const MAX_CHUNK_CHARS = 2000;

export function splitIntoChunks(text: string, maxLen: number): string[] {
  const t = text.trim();
  if (t.length === 0) return [];
  if (t.length <= maxLen) return [t];
  const parts: string[] = [];
  let start = 0;
  while (start < t.length) {
    let end = Math.min(start + maxLen, t.length);
    if (end < t.length) {
      const slice = t.slice(start, end);
      const lastPara = slice.lastIndexOf("\n\n");
      const lastSp = slice.lastIndexOf(" ");
      const breakAt = lastPara > maxLen * 0.5 ? lastPara : lastSp > maxLen * 0.5 ? lastSp : end;
      end = start + (breakAt > start ? breakAt : end);
    }
    parts.push(t.slice(start, end).trim());
    start = end;
  }
  return parts.filter((p) => p.length > 0);
}

function blocksToPlainText(blocks: unknown, locale: "fr" | "en"): string {
  if (!Array.isArray(blocks)) return "";
  const lines: string[] = [];
  for (const raw of blocks) {
    const block = raw as CmsBlock;
    if (!block || typeof block !== "object" || !("type" in block)) continue;
    if (block.type === "hero") {
      lines.push(locale === "fr" ? block.titleFr : block.titleEn);
      const sub = locale === "fr" ? block.subtitleFr : block.subtitleEn;
      if (sub?.trim()) lines.push(sub.trim());
    } else if (block.type === "heading") {
      lines.push(locale === "fr" ? block.textFr : block.textEn);
    } else if (block.type === "paragraph") {
      lines.push(locale === "fr" ? block.textFr : block.textEn);
    } else if (block.type === "cta") {
      const label = locale === "fr" ? block.labelFr : block.labelEn;
      lines.push(`${label} (${block.href})`);
    }
  }
  return lines.filter(Boolean).join("\n\n");
}

export async function buildKnowledgeChunkRecords(): Promise<KnowledgeChunkRecord[]> {
  getDb();
  const [offerings, categories, cmsPages, contact, footerColumns] = await Promise.all([
    ServiceOffering.findAll({
      where: { isActive: true },
      order: [["createdAt", "ASC"]],
      limit: 200,
    }),
    ServiceCategory.findAll({ order: [["createdAt", "ASC"]], limit: 20 }),
    CmsPage.findAll({
      where: { published: true },
      order: [["updatedAt", "DESC"]],
      limit: 100,
    }),
    getSiteContactSettings(),
    getFooterStructure(),
  ]);

  const out: KnowledgeChunkRecord[] = [];

  for (const o of offerings) {
    for (const locale of ["fr", "en"] as const) {
      const title = locale === "fr" ? o.titleFr : o.titleEn;
      const desc = locale === "fr" ? o.descriptionFr : o.descriptionEn;
      const price = (o.basePriceCents / 100).toFixed(2);
      const text = [
        `Service: ${title}`,
        `Durée indicative / Duration: ${o.baseDurationMin} minutes`,
        `Prix de base / Base price: ${price} ${o.currency}`,
        desc?.trim() ? `Description: ${desc.trim()}` : null,
        `Identifiant interne (offering id): ${o.id}`,
        `Slug: ${o.slug}`,
      ]
        .filter(Boolean)
        .join("\n");
      out.push({
        chunkKey: `offering:${o.id}:${locale}:0`,
        sourceType: "offering",
        sourceId: o.id,
        locale,
        chunkIndex: 0,
        text,
      });
    }
  }

  for (const c of categories) {
    for (const locale of ["fr", "en"] as const) {
      const title = locale === "fr" ? c.titleFr : c.titleEn;
      out.push({
        chunkKey: `category:${c.id}:${locale}:0`,
        sourceType: "category",
        sourceId: c.id,
        locale,
        chunkIndex: 0,
        text: `Catégorie / Category (${c.key}): ${title}`,
      });
    }
  }

  for (const page of cmsPages) {
    const loc = page.locale === "en" ? "en" : "fr";
    const raw = blocksToPlainText(page.blocks, loc);
    const pieces = splitIntoChunks(raw, MAX_CHUNK_CHARS);
    if (pieces.length === 0) {
      const fallback = `${page.title}\nslug: ${page.slug}`;
      out.push({
        chunkKey: `cms_page:${page.id}:${loc}:0`,
        sourceType: "cms_page",
        sourceId: page.id,
        locale: loc,
        chunkIndex: 0,
        text: `Page CMS: ${page.title}\n${fallback}`,
      });
      continue;
    }
    pieces.forEach((piece, i) => {
      out.push({
        chunkKey: `cms_page:${page.id}:${loc}:${i}`,
        sourceType: "cms_page",
        sourceId: page.id,
        locale: loc,
        chunkIndex: i,
        text: `Page CMS: ${page.title} (slug: ${page.slug})\n${piece}`,
      });
    });
  }

  const footerFr = footerColumns
    .map((col) => {
      const links = col.links.map((l) => `${l.labelFr} -> ${l.href}`).join("; ");
      return `${col.titleFr}: ${links}`;
    })
    .join("\n");
  const footerEn = footerColumns
    .map((col) => {
      const links = col.links.map((l) => `${l.labelEn} -> ${l.href}`).join("; ");
      return `${col.titleEn}: ${links}`;
    })
    .join("\n");

  out.push({
    chunkKey: `site_info:contact:fr:0`,
    sourceType: "site_info",
    sourceId: "contact",
    locale: "fr",
    chunkIndex: 0,
    text: [
      "Informations de contact BlueWave (ne pas inventer d'autres coordonnées).",
      `Téléphone: ${contact.phone}`,
      `Courriel: ${contact.email}`,
      contact.addresses.length
        ? `Adresses: ${contact.addresses.map((a) => `${a.label} ${a.line1}`).join("; ")}`
        : null,
      `Pied de page (liens): ${footerFr || "(vide)"}`,
      "Pour une soumission formelle, le client peut utiliser le formulaire Soumission sur le site.",
      "Pour réserver un rendez-vous avec horaire et adresse, utiliser la page Réservation du site.",
    ]
      .filter(Boolean)
      .join("\n"),
  });

  out.push({
    chunkKey: `site_info:contact:en:0`,
    sourceType: "site_info",
    sourceId: "contact",
    locale: "en",
    chunkIndex: 0,
    text: [
      "BlueWave contact information (do not invent other coordinates).",
      `Phone: ${contact.phone}`,
      `Email: ${contact.email}`,
      contact.addresses.length
        ? `Addresses: ${contact.addresses.map((a) => `${a.label} ${a.line1}`).join("; ")}`
        : null,
      `Footer links: ${footerEn || "(empty)"}`,
      "For a formal quote request, clients can use the Quote form on the website.",
      "To book an appointment with time slot and address, use the Booking page on the website.",
    ]
      .filter(Boolean)
      .join("\n"),
  });

  return out;
}
