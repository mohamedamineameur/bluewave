import Link from "next/link";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";

import type { AppLocale } from "@/i18n/routing";
import { Button } from "@/ui/components/Button";
import { Container } from "@/ui/components/Container";

export const metadata: Metadata = {
  title: "BlueWave | Sign in",
  description: "Secure sign-in for BlueWave clients and staff.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function SignInPage() {
  const t = await getTranslations("Brand");
  const locale = (await getLocale()) as AppLocale;

  return (
    <Container className="py-16">
      <h1 className="text-3xl font-semibold tracking-tight">{t("name")}</h1>
      <p className="mt-4 text-foreground/70">Connexion</p>
      <div className="mt-8">
        <Link href={`/api/auth/signin/google?callbackUrl=/${locale}`}>
          <Button size="lg">Continuer avec Google</Button>
        </Link>
      </div>
      <p className="mt-4 text-sm text-foreground/70">
        Administration:{" "}
        <Link href={`/${locale}/admin/signin`} className="font-medium text-primary hover:underline">
          connexion admin
        </Link>
      </p>
    </Container>
  );
}

