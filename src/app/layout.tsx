import type { Metadata } from "next";

import { AuthSessionProvider } from "./AuthSessionProvider";
import { getMetadataBase } from "@/seo/metadata";
import "./globals.css";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
  title: "BlueWave",
  description: "Services résidentiels premium à Gatineau et Ottawa",
  alternates: {
    canonical: "/fr",
    languages: {
      fr: "/fr",
      en: "/en",
    },
  },
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
  openGraph: {
    title: "BlueWave",
    description: "Services résidentiels premium à Gatineau et Ottawa",
    url: "/fr",
    siteName: "BlueWave",
    type: "website",
    images: [{ url: "/hero-worker-v2.png" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "BlueWave",
    description: "Services résidentiels premium à Gatineau et Ottawa",
    images: ["/hero-worker-v2.png"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <AuthSessionProvider>{children}</AuthSessionProvider>
      </body>
    </html>
  );
}
