import { z } from "zod";

import type { SiteConfig } from "@/types/siteConfig";

const HexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);

const LocaleText = z.object({
  fr: z.string().min(0).max(4000),
  en: z.string().min(0).max(4000),
});

export const SiteThemeTokensSchema = z.object({
  colors: z.object({
    primary: HexColor,
    primaryForeground: HexColor,
    background: HexColor,
    surface: HexColor,
    foreground: HexColor,
    accent: HexColor.optional(),
    muted: HexColor.optional(),
  }),
  radii: z
    .object({
      sm: z.string().max(40).optional(),
      md: z.string().max(40).optional(),
      lg: z.string().max(40).optional(),
      xl: z.string().max(40).optional(),
    })
    .optional(),
  shadows: z
    .object({
      sm: z.string().max(80).optional(),
      md: z.string().max(120).optional(),
      lg: z.string().max(160).optional(),
    })
    .optional(),
  spacing: z
    .object({
      xs: z.string().max(40).optional(),
      sm: z.string().max(40).optional(),
      md: z.string().max(40).optional(),
      lg: z.string().max(40).optional(),
      xl: z.string().max(40).optional(),
    })
    .optional(),
  typography: z
    .object({
      fontSans: z.string().max(120).optional(),
      fontMono: z.string().max(120).optional(),
    })
    .optional(),
});

export const SiteAssetsSchema = z
  .object({
    logoPath: z.string().max(240).optional(),
    faviconPath: z.string().max(240).optional(),
    homeHeroImagePath: z.string().max(240).optional(),
    aiAgentAvatarPath: z.string().max(240).optional(),
  })
  .optional();

export const SiteAiSchema = z
  .object({
    name: z.object({ fr: z.string().min(1).max(80), en: z.string().min(1).max(80) }).optional(),
  })
  .optional();

export const SiteContactSchema = z
  .object({
    phone: z.string().min(3).max(30).optional(),
    email: z.email().max(320).optional(),
    addresses: z
      .array(z.object({ label: z.string().max(120), line1: z.string().max(240) }))
      .max(20)
      .optional(),
  })
  .optional();

export const SiteSeoSchema = z
  .object({
    titleTemplate: z.object({ fr: z.string().max(160), en: z.string().max(160) }).optional(),
    defaultDescription: z.object({ fr: z.string().max(400), en: z.string().max(400) }).optional(),
  })
  .optional();

const HomeHeroBlockSchema = z.object({
  type: z.literal("home.hero"),
  id: z.string().min(1).max(80),
  title: z.object({ fr: z.string().min(1).max(400), en: z.string().min(1).max(400) }),
  subtitle: z.object({ fr: z.string().min(1).max(4000), en: z.string().min(1).max(4000) }),
});

const HomeFeaturesBlockSchema = z.object({
  type: z.literal("home.features"),
  id: z.string().min(1).max(80),
  items: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        title: z.object({ fr: z.string().min(1).max(200), en: z.string().min(1).max(200) }),
        text: z.object({ fr: z.string().min(1).max(800), en: z.string().min(1).max(800) }),
      }),
    )
    .min(1)
    .max(12),
});

const HomeFooterBlockSchema = z.object({
  type: z.literal("global.footer"),
  id: z.string().min(1).max(80),
  bottomText: z.object({ fr: z.string().max(240), en: z.string().max(240) }),
});

const SiteRelativePathSchema = z
  .string()
  .min(1)
  .max(240)
  .refine((p) => p.startsWith("/"), { message: "path_must_start_with_slash" })
  .refine((p) => !p.includes(".."), { message: "path_invalid" })
  .refine((p) => !p.includes("//"), { message: "path_invalid" });

const BilingualPathSchema = z.object({
  fr: SiteRelativePathSchema,
  en: SiteRelativePathSchema,
});

const HomeCtaBlockSchema = z.object({
  type: z.literal("home.cta"),
  id: z.string().min(1).max(80),
  title: z.object({ fr: z.string().min(1).max(200), en: z.string().min(1).max(200) }),
  description: z.object({ fr: z.string().max(800), en: z.string().max(800) }).optional(),
  primaryLabel: z.object({ fr: z.string().min(1).max(80), en: z.string().min(1).max(80) }),
  primaryHref: BilingualPathSchema,
  secondaryLabel: z.object({ fr: z.string().min(1).max(80), en: z.string().min(1).max(80) }).optional(),
  secondaryHref: BilingualPathSchema.optional(),
});

const HomeProseBlockSchema = z.object({
  type: z.literal("home.prose"),
  id: z.string().min(1).max(80),
  title: z.object({ fr: z.string().min(1).max(200), en: z.string().min(1).max(200) }),
  body: z.object({ fr: z.string().min(1).max(8000), en: z.string().min(1).max(8000) }),
});

const HomeTestimonialsBlockSchema = z.object({
  type: z.literal("home.testimonials"),
  id: z.string().min(1).max(80),
  items: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        quote: z.object({ fr: z.string().min(1).max(600), en: z.string().min(1).max(600) }),
        author: z.object({ fr: z.string().min(1).max(120), en: z.string().min(1).max(120) }),
        role: z.object({ fr: z.string().max(120), en: z.string().max(120) }).optional(),
      }),
    )
    .min(1)
    .max(8),
});

const HomeFaqBlockSchema = z.object({
  type: z.literal("home.faq"),
  id: z.string().min(1).max(80),
  items: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        question: z.object({ fr: z.string().min(1).max(400), en: z.string().min(1).max(400) }),
        answer: z.object({ fr: z.string().min(1).max(4000), en: z.string().min(1).max(4000) }),
      }),
    )
    .min(1)
    .max(24),
});

export const SiteBlockSchema = z.discriminatedUnion("type", [
  HomeHeroBlockSchema,
  HomeFeaturesBlockSchema,
  HomeFooterBlockSchema,
  HomeCtaBlockSchema,
  HomeProseBlockSchema,
  HomeTestimonialsBlockSchema,
  HomeFaqBlockSchema,
]);

export const SitePageSchema = z.object({
  key: z.literal("home"),
  blocks: z.array(SiteBlockSchema).max(60),
});

export const SiteConfigSchema = z.object({
  schemaVersion: z.literal(1),
  theme: SiteThemeTokensSchema,
  assets: SiteAssetsSchema,
  ai: SiteAiSchema,
  contact: SiteContactSchema,
  seo: SiteSeoSchema,
  pages: z.object({
    home: SitePageSchema,
  }),
});

const PRIMARY_FOREGROUND_BY_PRIMARY: Record<string, string> = {
  "#f59e0b": "#0b0b0d",
  "#84cc16": "#0b0b0d",
  "#a3e635": "#0b0b0d",
  "#22c55e": "#0b0b0d",
  "#14b8a6": "#001018",
  "#06b6d4": "#001018",
  "#0ea5e9": "#001018",
  "#fb7185": "#0b0b0d",
  "#f43f5e": "#0b0b0d",
  "#ef4444": "#ffffff",
  "#2563eb": "#ffffff",
  "#1d4ed8": "#ffffff",
  "#4f46e5": "#ffffff",
  "#7c3aed": "#ffffff",
  "#8b5cf6": "#ffffff",
  "#a855f7": "#ffffff",
};

function migrateSiteConfig(raw: unknown): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const r: any = raw;
  if (r.schemaVersion !== 1) return raw;
  const primary = r?.theme?.colors?.primary;
  const current = r?.theme?.colors?.primaryForeground;
  if (typeof current === "string" && /^#[0-9a-fA-F]{6}$/.test(current)) return raw;
  if (typeof primary !== "string") return raw;
  const migrated = structuredClone(r);
  migrated.theme = migrated.theme ?? {};
  migrated.theme.colors = migrated.theme.colors ?? {};
  migrated.theme.colors.primaryForeground = PRIMARY_FOREGROUND_BY_PRIMARY[primary] ?? "#ffffff";
  return migrated;
}

export function parseSiteConfig(raw: unknown): SiteConfig {
  return SiteConfigSchema.parse(migrateSiteConfig(raw)) as SiteConfig;
}

export function safeParseSiteConfig(raw: unknown) {
  return SiteConfigSchema.safeParse(migrateSiteConfig(raw));
}

