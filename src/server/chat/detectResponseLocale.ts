import { franc } from "franc";

import type { AppLocale } from "@/i18n/routing";

export function detectResponseLocale(userMessage: string, pageLocale: AppLocale): "fr" | "en" {
  const trimmed = userMessage.trim();
  if (trimmed.length < 12) {
    return pageLocale;
  }

  const code = franc(trimmed, { minLength: 12 });
  if (code === "fra") return "fr";
  if (code === "eng") return "en";
  return pageLocale;
}
