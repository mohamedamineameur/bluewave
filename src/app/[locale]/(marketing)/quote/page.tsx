import type { Metadata } from "next";

import { marketingMetadata } from "@/seo/metadata";
import { Container } from "@/ui/components/Container";
import { QuoteForm } from "../soumission/QuoteForm";

export const metadata: Metadata = marketingMetadata({
  locale: "en",
  titleFr: "BlueWave | Soumission services résidentiels",
  titleEn: "BlueWave | Residential services quote",
  descriptionFr: "Demandez une soumission rapide pour vos services piscine et maison.",
  descriptionEn: "Request a fast quote for your pool and home services.",
  pathFr: "/fr/soumission",
  pathEn: "/en/quote",
});

export default function QuotePageEn() {
  return (
    <Container className="py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Request a quote</h1>
      <p className="mt-4 max-w-2xl text-foreground/70">
        Describe your request and we will get back quickly with a clear estimate.
      </p>
      <QuoteForm />
    </Container>
  );
}

