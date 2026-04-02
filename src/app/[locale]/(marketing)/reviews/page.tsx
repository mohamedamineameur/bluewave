import type { Metadata } from "next";

import { marketingMetadata } from "@/seo/metadata";
import { Container } from "@/ui/components/Container";

export const metadata: Metadata = marketingMetadata({
  locale: "en",
  titleFr: "BlueWave | Avis clients",
  titleEn: "BlueWave | Customer reviews",
  descriptionFr: "Consultez les avis clients BlueWave à Gatineau/Ottawa.",
  descriptionEn: "Read BlueWave customer reviews in Gatineau/Ottawa.",
  pathFr: "/fr/avis",
  pathEn: "/en/reviews",
});

export default function ReviewsPageEn() {
  return (
    <Container className="py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Customer reviews</h1>
      <p className="mt-4 text-foreground/70">To be completed: published reviews list.</p>
    </Container>
  );
}

