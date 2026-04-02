import type { Metadata } from "next";

import { marketingMetadata } from "@/seo/metadata";
import { Container } from "@/ui/components/Container";

export const metadata: Metadata = marketingMetadata({
  locale: "fr",
  titleFr: "BlueWave | Avis clients",
  titleEn: "BlueWave | Customer reviews",
  descriptionFr: "Consultez les avis clients BlueWave à Gatineau/Ottawa.",
  descriptionEn: "Read BlueWave customer reviews in Gatineau/Ottawa.",
  pathFr: "/fr/avis",
  pathEn: "/en/reviews",
});

export default function ReviewsPageFr() {
  return (
    <Container className="py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Avis clients</h1>
      <p className="mt-4 text-foreground/70">À compléter: affichage des avis publiés.</p>
    </Container>
  );
}

