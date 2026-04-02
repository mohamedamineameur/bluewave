import type { AppLocale } from "@/i18n/routing";

export const QUOTE_STATUS_KEYS = ["new", "in_review", "answered", "closed"] as const;
export type QuoteStatus = (typeof QUOTE_STATUS_KEYS)[number];

export type QuoteAdminDetail = {
  phone: string | null;
  description: string;
  address: string | null;
  preferredDates: string | null;
  requestLocale: string;
  createdAtIso: string;
  updatedAtIso: string;
  categoryKey: "pool" | "handyman";
  assignedStaffName: string | null;
};

export type QuoteItem = {
  id: string;
  publicRef: string;
  name: string;
  email: string;
  categoryLabel: string;
  status: QuoteStatus;
  createdAt: string;
  assignedStaffUserId: string | null;
  internalNotes: string | null;
  detail: QuoteAdminDetail;
};

export function quoteStatusLabel(locale: AppLocale, status: QuoteStatus): string {
  const m: Record<QuoteStatus, [string, string]> = {
    new: ["Nouvelle demande", "New"],
    in_review: ["En traitement", "In review"],
    answered: ["Réponse envoyée", "Answered"],
    closed: ["Fermée", "Closed"],
  };
  const [fr, en] = m[status];
  return locale === "fr" ? fr : en;
}

export function quoteCategoryLabel(locale: AppLocale, category: "pool" | "handyman"): string {
  const labels: Record<"pool" | "handyman", [string, string]> = {
    pool: ["Piscine", "Pool"],
    handyman: ["Homme à tout faire", "Handyman"],
  };
  const [fr, en] = labels[category];
  return locale === "fr" ? fr : en;
}
