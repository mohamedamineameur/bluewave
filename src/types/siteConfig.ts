export type SiteConfigSchemaVersion = 1;

export type AppLocale = "fr" | "en";

export type SiteThemeTokens = {
  colors: {
    primary: string;
    primaryForeground: string;
    background: string;
    surface: string;
    foreground: string;
    accent?: string;
    muted?: string;
  };
  radii?: {
    sm?: string;
    md?: string;
    lg?: string;
    xl?: string;
  };
  shadows?: {
    sm?: string;
    md?: string;
    lg?: string;
  };
  spacing?: {
    xs?: string;
    sm?: string;
    md?: string;
    lg?: string;
    xl?: string;
  };
  typography?: {
    fontSans?: string;
    fontMono?: string;
  };
};

export type SiteAssets = {
  logoPath?: string;
  faviconPath?: string;
  homeHeroImagePath?: string;
  aiAgentAvatarPath?: string;
};

export type SiteAiAgent = {
  name?: { fr: string; en: string };
};

export type SiteContact = {
  phone?: string;
  email?: string;
  addresses?: Array<{ label: string; line1: string }>;
};

export type SiteSeo = {
  titleTemplate?: { fr: string; en: string };
  defaultDescription?: { fr: string; en: string };
};

export type BlockId = string;

export type PageKey = "home";

export type HomeHeroBlock = {
  type: "home.hero";
  id: BlockId;
  title: { fr: string; en: string };
  subtitle: { fr: string; en: string };
};

export type HomeFeaturesBlock = {
  type: "home.features";
  id: BlockId;
  items: Array<{
    id: string;
    title: { fr: string; en: string };
    text: { fr: string; en: string };
  }>;
};

export type HomeFooterBlock = {
  type: "global.footer";
  id: BlockId;
  bottomText: { fr: string; en: string };
};

export type BilingualPath = {
  fr: string;
  en: string;
};

export type HomeCtaBlock = {
  type: "home.cta";
  id: BlockId;
  title: { fr: string; en: string };
  description?: { fr: string; en: string };
  primaryLabel: { fr: string; en: string };
  primaryHref: BilingualPath;
  secondaryLabel?: { fr: string; en: string };
  secondaryHref?: BilingualPath;
};

export type HomeProseBlock = {
  type: "home.prose";
  id: BlockId;
  title: { fr: string; en: string };
  body: { fr: string; en: string };
};

export type HomeTestimonialsBlock = {
  type: "home.testimonials";
  id: BlockId;
  items: Array<{
    id: string;
    quote: { fr: string; en: string };
    author: { fr: string; en: string };
    role?: { fr: string; en: string };
  }>;
};

export type HomeFaqBlock = {
  type: "home.faq";
  id: BlockId;
  items: Array<{
    id: string;
    question: { fr: string; en: string };
    answer: { fr: string; en: string };
  }>;
};

export type SiteBlock =
  | HomeHeroBlock
  | HomeFeaturesBlock
  | HomeFooterBlock
  | HomeCtaBlock
  | HomeProseBlock
  | HomeTestimonialsBlock
  | HomeFaqBlock;

export type SitePage = {
  key: PageKey;
  blocks: SiteBlock[];
};

export type SiteConfig = {
  schemaVersion: SiteConfigSchemaVersion;
  theme: SiteThemeTokens;
  assets?: SiteAssets;
  ai?: SiteAiAgent;
  contact?: SiteContact;
  seo?: SiteSeo;
  pages: Record<PageKey, SitePage>;
};

export type SiteConfigPatchOp =
  | { op: "set"; path: string; value: unknown }
  | { op: "unset"; path: string }
  | { op: "arrayInsert"; path: string; index: number; value: unknown }
  | { op: "arrayRemove"; path: string; index: number }
  | { op: "arrayMove"; path: string; from: number; to: number };

export type SiteConfigPatch = {
  ops: SiteConfigPatchOp[];
};

