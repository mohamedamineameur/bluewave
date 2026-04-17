import type { AppLocale } from "@/i18n/routing";
import type { LocalizedPathKey } from "@/i18n/paths";
import { localizedPath } from "@/i18n/paths";

export type FooterLinkPreset = {
  id: string;
  pathKey: LocalizedPathKey;
  labelFr: string;
  labelEn: string;
};

export const FOOTER_LINK_PRESETS: FooterLinkPreset[] = [
  { id: "home", pathKey: "home", labelFr: "Accueil", labelEn: "Home" },
  { id: "services", pathKey: "services", labelFr: "Services", labelEn: "Services" },
  { id: "catalog", pathKey: "catalog", labelFr: "Catalogue", labelEn: "Catalog" },
  { id: "pools", pathKey: "pools", labelFr: "Piscines", labelEn: "Pools" },
  { id: "handyman", pathKey: "handyman", labelFr: "Homme à tout faire", labelEn: "Handyman" },
  { id: "reviews", pathKey: "reviews", labelFr: "Avis", labelEn: "Reviews" },
  { id: "quote", pathKey: "quote", labelFr: "Soumission / devis", labelEn: "Quote request" },
  { id: "book", pathKey: "book", labelFr: "Réservation", labelEn: "Booking" },
  { id: "account", pathKey: "account", labelFr: "Mon compte", labelEn: "My account" },
];

export const FOOTER_DESTINATION_CUSTOM = "custom" as const;

export function hrefForPreset(appLocale: AppLocale, pathKey: LocalizedPathKey): string {
  const path = localizedPath(appLocale, pathKey);
  if (path === "/") {
    return `/${appLocale}`;
  }
  return `/${appLocale}${path}`;
}

function normalizeHrefPath(h: string): string {
  const t = h.trim();
  if (t.length > 1 && t.endsWith("/")) {
    return t.slice(0, -1);
  }
  return t;
}

export function detectPresetFromHref(href: string): LocalizedPathKey | typeof FOOTER_DESTINATION_CUSTOM {
  const t = normalizeHrefPath(href);
  for (const loc of ["fr", "en"] as AppLocale[]) {
    for (const p of FOOTER_LINK_PRESETS) {
      const expected = normalizeHrefPath(hrefForPreset(loc, p.pathKey));
      if (t === expected) {
        return p.pathKey;
      }
    }
  }
  return FOOTER_DESTINATION_CUSTOM;
}
