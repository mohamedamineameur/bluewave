import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import type { AppLocale } from "@/i18n/routing";
import { getAdminSessionUserId } from "@/server/auth/adminSession";
import { Container } from "@/ui/components/Container";
import { AdminSignInForm } from "./AdminSignInForm";

export const metadata: Metadata = {
  title: "BlueWave | Admin sign in",
  description: "Secure sign-in for BlueWave admin and staff.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminSignInPage() {
  const locale = (await getLocale()) as AppLocale;
  const userId = await getAdminSessionUserId();
  if (userId) {
    redirect(`/${locale}/admin`);
  }

  return (
    <Container className="py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Connexion administration</h1>
      <p className="mt-4 text-foreground/70">
        Acces reserve aux comptes admin et staff. Connexion email/mot de passe uniquement.
      </p>
      <AdminSignInForm locale={locale} />
    </Container>
  );
}

