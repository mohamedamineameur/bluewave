import type { AppLocale } from "./routing";

export type LocalizedPathKey =
  | "home"
  | "services"
  | "catalog"
  | "pools"
  | "handyman"
  | "reviews"
  | "quote"
  | "book"
  | "account"
  | "admin";

const PATHS: Record<AppLocale, Record<LocalizedPathKey, string>> = {
  fr: {
    home: "/",
    services: "/services",
    catalog: "/catalogue",
    pools: "/services/piscines",
    handyman: "/services/handyman",
    reviews: "/avis",
    quote: "/soumission",
    book: "/reservation",
    account: "/compte",
    admin: "/admin",
  },
  en: {
    home: "/",
    services: "/services",
    catalog: "/catalog",
    pools: "/services/pools",
    handyman: "/services/handyman",
    reviews: "/reviews",
    quote: "/quote",
    book: "/booking",
    account: "/account",
    admin: "/admin",
  },
};

export function localizedPath(locale: AppLocale, key: LocalizedPathKey): string {
  return PATHS[locale][key];
}

