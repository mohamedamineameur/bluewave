import { describe, expect, it } from "vitest";

import { getDefaultSiteConfig } from "./defaultSiteConfig";
import { SiteConfigPatchSchema, applySiteConfigPatch } from "./siteConfigPatch";
import { parseSiteConfig } from "./siteConfigSchema";

describe("siteConfigPatch", () => {
  it("parses the default config (happy path)", () => {
    const cfg = getDefaultSiteConfig();
    expect(parseSiteConfig(cfg).schemaVersion).toBe(1);
  });

  it("accepts ai agent name and avatar path (happy path)", () => {
    const cfg = getDefaultSiteConfig();
    const parsed = parseSiteConfig({
      ...cfg,
      assets: { ...(cfg.assets ?? {}), aiAgentAvatarPath: "/chat-ava.png" },
      ai: { name: { fr: "Sophie", en: "Sophie" } },
    });
    expect(parsed.assets?.aiAgentAvatarPath).toBe("/chat-ava.png");
    expect(parsed.ai?.name?.fr).toBe("Sophie");
  });

  it("applies a set op (happy path)", () => {
    const cfg = getDefaultSiteConfig();
    const patch = SiteConfigPatchSchema.parse({
      ops: [{ op: "set", path: "/theme/colors/primary", value: "#123456" }],
    });

    const out = applySiteConfigPatch(cfg, patch);
    expect("error" in out).toBe(false);
    if ("error" in out) return;
    expect((out.config as any).theme.colors.primary).toBe("#123456");
  });

  it("rejects invalid patch paths (security)", () => {
    const cfg = getDefaultSiteConfig();
    const patch = { ops: [{ op: "set", path: "/theme/../colors/primary", value: "#123456" }] };
    const out = applySiteConfigPatch(cfg, patch);
    expect(out).toEqual({ error: "invalid_patch" });
  });

  it("rejects patches that would produce invalid config (validation failure)", () => {
    const cfg = getDefaultSiteConfig();
    const patch = SiteConfigPatchSchema.parse({
      ops: [{ op: "set", path: "/theme/colors/primary", value: "not-a-hex" }],
    });
    const out = applySiteConfigPatch(cfg, patch);
    expect(out).toEqual({ error: "patched_config_invalid" });
  });

  it("moves blocks with arrayMove (happy path)", () => {
    const cfg = getDefaultSiteConfig();
    const patch = SiteConfigPatchSchema.parse({
      ops: [{ op: "arrayMove", path: "/pages/home/blocks", from: 0, to: 2 }],
    });
    const out = applySiteConfigPatch(cfg, patch);
    expect("error" in out).toBe(false);
    if ("error" in out) return;
    const blocks = (out.config as any).pages.home.blocks as Array<{ id: string }>;
    expect(blocks.map((b) => b.id)).toEqual(["features", "footer", "hero"]);
  });

  it("parses config with extended homepage blocks (cta, prose, testimonials, faq)", () => {
    const cfg = getDefaultSiteConfig();
    const extended = {
      ...cfg,
      pages: {
        home: {
          ...cfg.pages.home,
          blocks: [
            ...cfg.pages.home.blocks,
            {
              type: "home.cta" as const,
              id: "cta-1",
              title: { fr: "Agir", en: "Act" },
              primaryLabel: { fr: "Go", en: "Go" },
              primaryHref: { fr: "/reservation", en: "/booking" },
            },
            {
              type: "home.prose" as const,
              id: "prose-1",
              title: { fr: "Titre", en: "Title" },
              body: { fr: "Corps.", en: "Body." },
            },
            {
              type: "home.testimonials" as const,
              id: "t1",
              items: [
                {
                  id: "ti1",
                  quote: { fr: "Bien.", en: "Good." },
                  author: { fr: "A", en: "A" },
                },
              ],
            },
            {
              type: "home.faq" as const,
              id: "f1",
              items: [
                {
                  id: "fi1",
                  question: { fr: "Q?", en: "Q?" },
                  answer: { fr: "R.", en: "A." },
                },
              ],
            },
          ],
        },
      },
    };
    const parsed = parseSiteConfig(extended);
    expect(parsed.pages.home.blocks.some((b) => b.type === "home.cta")).toBe(true);
    expect(parsed.pages.home.blocks.some((b) => b.type === "home.faq")).toBe(true);
  });

  it("rejects out-of-bounds arrayRemove (error scenario)", () => {
    const cfg = getDefaultSiteConfig();
    const patch = SiteConfigPatchSchema.parse({
      ops: [{ op: "arrayRemove", path: "/pages/home/blocks", index: 999 }],
    });
    const out = applySiteConfigPatch(cfg, patch);
    expect(out).toEqual({ error: "patch_apply_failed" });
  });
});

