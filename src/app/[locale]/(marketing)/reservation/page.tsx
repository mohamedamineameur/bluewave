import type { Metadata } from "next";

import { marketingMetadata } from "@/seo/metadata";
import { Container } from "@/ui/components/Container";
import { BookingForm } from "../booking/BookingForm";

export const metadata: Metadata = marketingMetadata({
  locale: "fr",
  titleFr: "BlueWave | Réserver un service",
  titleEn: "BlueWave | Book a service",
  descriptionFr: "Réservez votre service piscine ou maison en moins d'une minute.",
  descriptionEn: "Book your pool or home service in under a minute.",
  pathFr: "/fr/reservation",
  pathEn: "/en/booking",
});

export default function BookingPageFr() {
  return (
    <Container className="py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Réserver un service</h1>
      <p className="mt-4 max-w-2xl text-foreground/70">
        Choisis un service et un créneau. On confirme ensuite les détails.
      </p>
      <BookingForm />
    </Container>
  );
}

