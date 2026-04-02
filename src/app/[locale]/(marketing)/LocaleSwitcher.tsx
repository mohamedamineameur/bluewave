"use client";

import Link from "next/link";
import { useLocale } from "next-intl";

import type { AppLocale } from "@/i18n/routing";

export function LocaleSwitcher() {
  const locale = useLocale() as AppLocale;
  const nextLocale: AppLocale = locale === "fr" ? "en" : "fr";

  return (
    <Link
      href={`/${nextLocale}`}
      className="text-sm font-medium text-foreground/70 hover:text-foreground"
    >
      {nextLocale.toUpperCase()}
    </Link>
  );
}

