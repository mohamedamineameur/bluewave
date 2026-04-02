import type { Metadata } from "next";

import { marketingMetadata } from "@/seo/metadata";
import { Container } from "@/ui/components/Container";
import { QuoteForm } from "./QuoteForm";

export const metadata: Metadata = marketingMetadata({
  locale: "fr",
  titleFr: "BlueWave | Soumission services résidentiels",
  titleEn: "BlueWave | Residential services quote",
  descriptionFr: "Demandez une soumission rapide pour vos services piscine et maison.",
  descriptionEn: "Request a fast quote for your pool and home services.",
  pathFr: "/fr/soumission",
  pathEn: "/en/quote",
});

export default function QuotePageFr() {
  return (
    <Container className="py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Demander une soumission</h1>
      <p className="mt-4 max-w-2xl text-foreground/70">
        Décris ton besoin et on te revient rapidement avec une estimation claire.
      </p>
      <QuoteForm />
    </Container>
  );
}

