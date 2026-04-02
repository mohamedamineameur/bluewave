import type { AppLocale } from "@/i18n/routing";

export function formatDurationMinutes(minutes: number, locale: AppLocale): string {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (locale === "fr") {
    return m > 0 ? `${h} h ${m} min` : `${h} h`;
  }
  return m > 0 ? `${h} h ${m} min` : `${h} h`;
}

export function formatMoney(cents: number, currency: string, locale: AppLocale): string {
  return new Intl.NumberFormat(locale === "fr" ? "fr-CA" : "en-CA", {
    style: "currency",
    currency: currency || "CAD",
  }).format(cents / 100);
}
