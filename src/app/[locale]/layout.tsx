import type { Metadata } from "next";
import type { ReactNode } from "react";

import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import type { AppLocale } from "@/i18n/routing";
import { isAppLocale } from "@/i18n/routing";
import { localizedAlternates } from "@/seo/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isAppLocale(locale)) {
    return {};
  }

  const isFr = locale === "fr";

  return {
    title: isFr ? "BlueWave | Services résidentiels" : "BlueWave | Residential Services",
    description: isFr
      ? "Services piscine et homme à tout faire à Gatineau/Ottawa."
      : "Pool and handyman services in Gatineau/Ottawa.",
    alternates: localizedAlternates("/fr", "/en"),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const resolvedParams = await params;

  if (!isAppLocale(resolvedParams.locale)) {
    notFound();
  }

  setRequestLocale(resolvedParams.locale);
  const messages = await getMessages({ locale: resolvedParams.locale as AppLocale });

  return (
    <NextIntlClientProvider locale={resolvedParams.locale} messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}

