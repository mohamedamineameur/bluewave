import type { MetadataRoute } from "next";

const BASE_URL = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "/fr",
    "/en",
    "/fr/services",
    "/en/services",
    "/fr/catalogue",
    "/en/catalog",
    "/fr/avis",
    "/en/reviews",
    "/fr/soumission",
    "/en/quote",
    "/fr/reservation",
    "/en/booking",
  ];

  return routes.map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: route === "/fr" || route === "/en" ? 1 : 0.7,
  }));
}

