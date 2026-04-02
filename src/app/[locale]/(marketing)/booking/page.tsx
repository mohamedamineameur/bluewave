import type { Metadata } from "next";

import { marketingMetadata } from "@/seo/metadata";
import { Container } from "@/ui/components/Container";
import { BookingForm } from "./BookingForm";

export const metadata: Metadata = marketingMetadata({
  locale: "en",
  titleFr: "BlueWave | Réserver un service",
  titleEn: "BlueWave | Book a service",
  descriptionFr: "Réservez votre service piscine ou maison en moins d'une minute.",
  descriptionEn: "Book your pool or home service in under a minute.",
  pathFr: "/fr/reservation",
  pathEn: "/en/booking",
});

export default function BookingPageEn() {
  return (
    <Container className="py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Book a service</h1>
      <p className="mt-4 max-w-2xl text-foreground/70">
        Choose a service and a date. You can refine details after confirmation.
      </p>
      <BookingForm />
    </Container>
  );
}

