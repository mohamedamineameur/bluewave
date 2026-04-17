import type { SiteConfig } from "@/types/siteConfig";

export function siteThemeToCssVars(config: SiteConfig): Record<string, string> {
  const c = config.theme.colors;
  const vars: Record<string, string> = {
    "--primary": c.primary,
    "--primary-foreground": c.primaryForeground,
    "--background": c.background,
    "--surface": c.surface,
    "--foreground": c.foreground,
    "--muted": c.muted ?? "#64748b",
    // Tailwind v4 tokens (avoid relying on @theme processing)
    "--color-primary": c.primary,
    "--color-primary-foreground": c.primaryForeground,
    "--color-background": c.background,
    "--color-surface": c.surface,
    "--color-foreground": c.foreground,
    "--color-muted": c.muted ?? "#64748b",
  };
  if (c.accent) vars["--accent"] = c.accent;
  if (c.accent) vars["--color-accent"] = c.accent;

  if (config.theme.radii) {
    if (config.theme.radii.sm) vars["--radius-sm"] = config.theme.radii.sm;
    if (config.theme.radii.md) vars["--radius-md"] = config.theme.radii.md;
    if (config.theme.radii.lg) vars["--radius-lg"] = config.theme.radii.lg;
    if (config.theme.radii.xl) vars["--radius-xl"] = config.theme.radii.xl;
  }

  if (config.theme.typography) {
    if (config.theme.typography.fontSans) vars["--font-sans"] = config.theme.typography.fontSans;
    if (config.theme.typography.fontMono) vars["--font-mono"] = config.theme.typography.fontMono;
  }

  return vars;
}

