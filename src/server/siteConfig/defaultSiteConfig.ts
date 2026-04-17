import type { SiteConfig } from "@/types/siteConfig";

export function getDefaultSiteConfig(): SiteConfig {
  return {
    schemaVersion: 1,
    theme: {
      colors: {
        primary: "#2563eb",
        primaryForeground: "#ffffff",
        background: "#0b1220",
        surface: "#0f1a2e",
        foreground: "#f8fafc",
        accent: "#22c55e",
        muted: "#94a3b8",
      },
      radii: { sm: "10px", md: "16px", lg: "24px", xl: "36px" },
    },
    assets: {
      logoPath: "/logo.png",
      faviconPath: "/icon.png",
      homeHeroImagePath: "/hero-worker-v2.png",
      aiAgentAvatarPath: "/chat-sophie-avatar.png",
    },
    ai: {
      name: { fr: "Sophie", en: "Sophie" },
    },
    pages: {
      home: {
        key: "home",
        blocks: [
          {
            type: "home.hero",
            id: "hero",
            title: {
              fr: "Services piscine et maison",
              en: "Pool and home services",
            },
            subtitle: {
              fr: "Réservez en 60 secondes. Intervention rapide à Gatineau/Ottawa.",
              en: "Book in 60 seconds. Fast service in Gatineau/Ottawa.",
            },
          },
          {
            type: "home.features",
            id: "features",
            items: [
              {
                id: "reactive",
                title: { fr: "Réactivité", en: "Responsiveness" },
                text: {
                  fr: "On confirme rapidement et on vous tient au courant.",
                  en: "Fast confirmation and clear updates.",
                },
              },
              {
                id: "quality",
                title: { fr: "Qualité", en: "Quality" },
                text: {
                  fr: "Des standards élevés et des finitions propres.",
                  en: "High standards and clean results.",
                },
              },
              {
                id: "simple",
                title: { fr: "Simple", en: "Simple" },
                text: {
                  fr: "Un parcours clair, sans frictions.",
                  en: "A clear, low-friction experience.",
                },
              },
            ],
          },
          {
            type: "global.footer",
            id: "footer",
            bottomText: { fr: "Gatineau · Ottawa", en: "Gatineau · Ottawa" },
          },
        ],
      },
    },
  };
}

