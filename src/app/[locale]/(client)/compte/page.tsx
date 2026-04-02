import Link from "next/link";
import { getLocale } from "next-intl/server";

import type { AppLocale } from "@/i18n/routing";
import { localizedPath } from "@/i18n/paths";
import { requireUser } from "@/server/auth/guards";
import { Button } from "@/ui/components/Button";
import { Container } from "@/ui/components/Container";
import { BookingsPanel } from "../BookingsPanel";
import { ClientProfileCard } from "../ClientProfileCard";
import { PaymentsHistory } from "../PaymentsHistory";

export default async function AccountPageFr() {
  const locale = (await getLocale()) as AppLocale;
  await requireUser(locale);

  return (
    <Container className="py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Compte</h1>
      <p className="mt-4 text-foreground/70">Prochains rendez-vous, historique et rebook en 1 clic.</p>
      <div className="mt-8">
        <Link href={`/${locale}${localizedPath(locale, "book")}`}>
          <Button>Nouvelle réservation</Button>
        </Link>
      </div>
      <BookingsPanel />
      <ClientProfileCard />
      <PaymentsHistory />
    </Container>
  );
}

