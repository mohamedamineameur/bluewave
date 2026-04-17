"use client";

import { useLocale } from "next-intl";
import type { CSSProperties } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import type { AppLocale, SiteBlock, SiteConfig } from "@/types/siteConfig";
import { Button } from "@/ui/components/Button";
import { BlockRenderer } from "@/ui/blocks/BlockRenderer";
import { cn } from "@/ui/cn";
import { siteThemeToCssVars } from "@/ui/theme/siteThemeToCssVars";
import { THEME_PALETTES } from "@/ui/theme/palettes";

const EMPTY_HOME_BLOCKS: SiteBlock[] = [];

function copy(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
}

type VersionsResponse = {
  versions: Array<{
    id: string;
    version: number;
    status: string;
    note: string;
    createdAt: string;
    createdBy: string | null;
  }>;
};

function clampHex(raw: string): string {
  const t = raw.trim();
  if (t === "") return "";
  if (/^#[0-9a-fA-F]{6}$/.test(t)) return t;
  return t;
}

function labelForBlock(locale: AppLocale, block: SiteBlock): string {
  switch (block.type) {
    case "home.hero":
      return copy(locale, "Bannière d’accueil", "Home banner");
    case "home.features":
      return copy(locale, "Arguments", "Highlights");
    case "global.footer":
      return copy(locale, "Pied de page", "Footer");
    case "home.cta":
      return copy(locale, "Appel à l’action", "Call-to-action");
    case "home.prose":
      return copy(locale, "Bloc texte", "Text block");
    case "home.testimonials":
      return copy(locale, "Témoignages", "Testimonials");
    case "home.faq":
      return copy(locale, "FAQ", "FAQ");
    default: {
      const _never: never = block;
      return String(_never);
    }
  }
}

function blockDescription(locale: AppLocale, block: SiteBlock): string {
  switch (block.type) {
    case "home.hero":
      return copy(locale, "Titre, sous-titre et visuel principal.", "Title, subtitle and main visual.");
    case "home.features":
      return copy(locale, "Les trois cartes sous la bannière.", "The three cards below the banner.");
    case "global.footer":
      return copy(locale, "Liens et colonnes en bas de page.", "Links and columns at the bottom.");
    case "home.cta":
      return copy(locale, "Bandeau avec boutons vers vos pages clés.", "Band with buttons to key pages.");
    case "home.prose":
      return copy(locale, "Titre et paragraphes (texte libre).", "Title and free-text paragraphs.");
    case "home.testimonials":
      return copy(locale, "Citations clients en cartes.", "Customer quotes in cards.");
    case "home.faq":
      return copy(locale, "Questions/réponses repliables.", "Expandable Q&A.");
    default:
      return "";
  }
}

const STRUCTURE_ADD_BLOCK_TYPES: Array<{ type: SiteBlock["type"]; labelFr: string; labelEn: string }> = [
  { type: "home.hero", labelFr: "Bannière hero", labelEn: "Hero banner" },
  { type: "home.features", labelFr: "Arguments (cartes)", labelEn: "Highlight cards" },
  { type: "home.cta", labelFr: "Appel à l’action", labelEn: "Call-to-action" },
  { type: "home.prose", labelFr: "Bloc texte", labelEn: "Text block" },
  { type: "home.testimonials", labelFr: "Témoignages", labelEn: "Testimonials" },
  { type: "home.faq", labelFr: "FAQ (questions / réponses)", labelEn: "FAQ (Q&A)" },
  { type: "global.footer", labelFr: "Pied de page", labelEn: "Footer" },
];

function uniqueBlockId(prefix: string, blocks: SiteBlock[]): string {
  const ids = new Set(blocks.map((b) => b.id));
  const base = prefix.replace(/[^a-z0-9-]/gi, "").slice(0, 24) || "section";
  let id = base;
  let n = 0;
  while (ids.has(id)) {
    n += 1;
    id = `${base}-${n}`;
  }
  return id;
}

function createDefaultBlock(type: SiteBlock["type"], blocks: SiteBlock[]): SiteBlock {
  switch (type) {
    case "home.hero":
      return {
        type: "home.hero",
        id: uniqueBlockId("hero", blocks),
        title: { fr: "Nouveau titre", en: "New title" },
        subtitle: {
          fr: "Ajoutez un sous-titre accrocheur.",
          en: "Add a compelling subtitle.",
        },
      };
    case "home.features":
      return {
        type: "home.features",
        id: uniqueBlockId("features", blocks),
        items: [
          {
            id: `item-${crypto.randomUUID().slice(0, 10)}`,
            title: { fr: "Argument", en: "Highlight" },
            text: { fr: "Description courte.", en: "Short description." },
          },
        ],
      };
    case "global.footer":
      return {
        type: "global.footer",
        id: uniqueBlockId("footer", blocks),
        bottomText: { fr: "", en: "" },
      };
    case "home.cta":
      return {
        type: "home.cta",
        id: uniqueBlockId("cta", blocks),
        title: { fr: "Prêt à réserver ?", en: "Ready to book?" },
        description: { fr: "Équipe locale, réponse rapide.", en: "Local team, fast response." },
        primaryLabel: { fr: "Réserver", en: "Book now" },
        primaryHref: { fr: "/reservation", en: "/booking" },
        secondaryLabel: { fr: "Demander une soumission", en: "Request a quote" },
        secondaryHref: { fr: "/soumission", en: "/quote" },
      };
    case "home.prose":
      return {
        type: "home.prose",
        id: uniqueBlockId("prose", blocks),
        title: { fr: "À propos", en: "About" },
        body: {
          fr: "Ajoutez ici un ou plusieurs paragraphes.",
          en: "Add one or more paragraphs here.",
        },
      };
    case "home.testimonials":
      return {
        type: "home.testimonials",
        id: uniqueBlockId("testimonials", blocks),
        items: [
          {
            id: `t-${crypto.randomUUID().slice(0, 10)}`,
            quote: { fr: "Service impeccable, équipe professionnelle.", en: "Impeccable service, professional team." },
            author: { fr: "Marie D.", en: "Jane D." },
            role: { fr: "Cliente, Gatineau", en: "Customer, Gatineau" },
          },
        ],
      };
    case "home.faq":
      return {
        type: "home.faq",
        id: uniqueBlockId("faq", blocks),
        items: [
          {
            id: `faq-${crypto.randomUUID().slice(0, 10)}`,
            question: { fr: "Comment réserver ?", en: "How do I book?" },
            answer: {
              fr: "Utilisez le bouton Réserver ou contactez-nous par téléphone.",
              en: "Use the Book button or call us.",
            },
          },
        ],
      };
    default: {
      const _never: never = type;
      return _never;
    }
  }
}

function SegmentedControl<T extends string>(props: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string }>;
  className?: string;
  size?: "default" | "compact";
}) {
  const compact = props.size === "compact";
  return (
    <div
      className={cn(
        "inline-flex rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-1 dark:bg-white/[0.04]",
        compact && "rounded-xl p-0.5",
        props.className,
      )}
      role="tablist"
    >
      {props.options.map((opt) => {
        const active = props.value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            className={cn(
              "min-w-0 flex-1 font-semibold transition-colors",
              compact
                ? cn(
                    "min-h-8 rounded-lg px-2 py-1 text-[0.65rem] leading-none sm:text-xs",
                    active
                      ? "bg-background text-foreground shadow-sm ring-1 ring-foreground/10"
                      : "text-foreground/60 hover:text-foreground",
                  )
                : cn(
                    "min-h-11 rounded-xl px-4 text-sm sm:px-5",
                    active
                      ? "bg-background text-foreground shadow-sm ring-1 ring-foreground/10"
                      : "text-foreground/60 hover:text-foreground",
                  ),
            )}
            onClick={() => props.onChange(opt.value)}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function ColorField(props: {
  locale: AppLocale;
  label: string;
  hint?: string;
  value: string;
  onChange: (next: string) => void;
}) {
  const safe = /^#[0-9a-fA-F]{6}$/.test(props.value) ? props.value : "#000000";
  return (
    <div className="space-y-3 rounded-2xl border border-foreground/10 bg-background/50 p-5 dark:bg-white/[0.02]">
      <div>
        <div className="text-sm font-semibold text-foreground">{props.label}</div>
        {props.hint ? <p className="mt-1.5 text-sm leading-relaxed text-foreground/65">{props.hint}</p> : null}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          aria-label={props.label}
          type="color"
          value={safe}
          onChange={(e) => props.onChange(e.target.value)}
          className="h-14 w-full max-w-[5.5rem] cursor-pointer rounded-xl border border-foreground/15 bg-background p-1.5 sm:h-16 sm:max-w-[6rem]"
        />
        <input
          className="h-14 min-h-14 w-full flex-1 rounded-xl border border-foreground/15 bg-background px-4 text-base"
          value={props.value}
          onChange={(e) => props.onChange(clampHex(e.target.value))}
          placeholder={copy(props.locale, "Ex. #2563eb", "e.g. #2563eb")}
          inputMode="text"
          autoComplete="off"
        />
      </div>
    </div>
  );
}

function ImageAssetCard(props: {
  locale: AppLocale;
  title: string;
  description: string;
  value: string;
  onUrlChange: (v: string) => void;
  uploadPurpose: "home_hero" | "ai_avatar";
  busy: boolean;
  onPickFile: (file: File) => void;
  aspectClass?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const hasImage = Boolean(props.value.trim());

  return (
    <section className="space-y-4">
      <header>
        <h3 className="text-base font-semibold tracking-tight text-foreground">{props.title}</h3>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-foreground/70">{props.description}</p>
      </header>

      <div className="rounded-2xl border border-foreground/10 bg-gradient-to-b from-foreground/[0.02] to-transparent p-6 dark:from-white/[0.03]">
        <div
          className={cn(
            "relative mx-auto flex max-h-52 items-center justify-center overflow-hidden rounded-xl bg-foreground/[0.04] dark:bg-white/[0.04]",
            props.aspectClass ?? "aspect-[16/10] max-w-md",
          )}
        >
          {hasImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={props.value}
              alt=""
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="p-8 text-center text-sm text-foreground/55">
              {copy(props.locale, "Aucune image pour l’instant.", "No image yet.")}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button
            type="button"
            className="min-h-12 rounded-xl px-6 text-base"
            disabled={props.busy}
            onClick={() => inputRef.current?.click()}
          >
            {props.busy
              ? copy(props.locale, "Envoi en cours…", "Uploading…")
              : hasImage
                ? copy(props.locale, "Remplacer l’image", "Replace image")
                : copy(props.locale, "Choisir une image", "Choose image")}
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            disabled={props.busy}
            onChange={(e) => {
              const inputEl = e.currentTarget;
              const file = e.target.files?.[0];
              if (!file) return;
              props.onPickFile(file);
              inputEl.value = "";
            }}
          />
          <p className="flex items-center text-sm text-foreground/60 sm:ml-1">
            {copy(props.locale, "PNG, JPG ou WebP · 6 Mo max", "PNG, JPG or WebP · 6 MB max")}
          </p>
        </div>

        <details className="group mt-6 rounded-xl border border-foreground/10 bg-background/60 open:border-foreground/15 dark:bg-white/[0.02]">
          <summary className="cursor-pointer select-none px-4 py-3.5 text-sm font-medium text-foreground/80 transition-colors hover:text-foreground">
            {copy(
              props.locale,
              "Lien ou chemin personnalisé (avancé)",
              "Custom URL or path (advanced)",
            )}
          </summary>
          <div className="border-t border-foreground/10 px-4 pb-4 pt-2">
            <label className="sr-only" htmlFor={`asset-url-${props.uploadPurpose}`}>
              URL
            </label>
            <textarea
              id={`asset-url-${props.uploadPurpose}`}
              rows={3}
              className="w-full resize-y rounded-xl border border-foreground/15 bg-background px-4 py-3 text-sm leading-relaxed"
              value={props.value}
              onChange={(e) => props.onUrlChange(e.target.value)}
              placeholder={copy(props.locale, "/chemin/vers/image.png ou URL complète", "/path/to/image.png or full URL")}
              spellCheck={false}
            />
          </div>
        </details>
      </div>
    </section>
  );
}

export function SiteBuilderPanel({ pageTitle, pageLead }: { pageTitle: string; pageLead: string }) {
  const locale = useLocale() as AppLocale;

  const [builderDockOpen, setBuilderDockOpen] = useState(false);
  const [draftVersionId, setDraftVersionId] = useState<string | null>(null);
  const [config, setConfig] = useState<SiteConfig | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [mode, setMode] = useState<"edit" | "ai">("edit");
  const [versions, setVersions] = useState<VersionsResponse["versions"]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [aiInstruction, setAiInstruction] = useState("");
  const [aiApplying, setAiApplying] = useState(false);
  const [activeTab, setActiveTab] = useState<"theme" | "content" | "structure">("content");
  const [assetUploadBusy, setAssetUploadBusy] = useState<null | "homeHeroImagePath" | "aiAgentAvatarPath">(null);
  const [assetUploadError, setAssetUploadError] = useState<string | null>(null);
  const [versionMenuOpen, setVersionMenuOpen] = useState(false);
  const versionMenuButtonRef = useRef<HTMLButtonElement>(null);
  const versionMenuPopupRef = useRef<HTMLUListElement>(null);
  const [versionMenuBox, setVersionMenuBox] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);

  const blocks = config?.pages.home.blocks ?? EMPTY_HOME_BLOCKS;
  const selectedBlock = useMemo(
    () => (selectedBlockId ? blocks.find((b) => b.id === selectedBlockId) ?? null : null),
    [blocks, selectedBlockId],
  );

  const layoutVersionMenu = useCallback(() => {
    const btn = versionMenuButtonRef.current;
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const margin = 8;
    const maxList = 280;
    const belowTop = r.bottom + 6;
    const spaceBelow = window.innerHeight - belowTop - margin;
    const spaceAbove = r.top - margin;
    let top: number;
    let maxHeight: number;
    if (spaceBelow >= 160 || spaceBelow >= spaceAbove) {
      top = belowTop;
      maxHeight = Math.min(maxList, Math.max(120, spaceBelow));
    } else {
      maxHeight = Math.min(maxList, Math.max(120, spaceAbove - 6));
      top = Math.max(margin, r.top - maxHeight - 6);
    }
    setVersionMenuBox({
      top,
      left: Math.max(margin, Math.min(r.left, window.innerWidth - r.width - margin)),
      width: r.width,
      maxHeight,
    });
  }, []);

  useEffect(() => {
    if (!versionMenuOpen) {
      setVersionMenuBox(null);
      return;
    }
    layoutVersionMenu();
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (versionMenuButtonRef.current?.contains(t)) return;
      if (versionMenuPopupRef.current?.contains(t)) return;
      setVersionMenuOpen(false);
    };
    const onLay = () => layoutVersionMenu();
    document.addEventListener("mousedown", onDown);
    window.addEventListener("resize", onLay);
    window.addEventListener("scroll", onLay, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("resize", onLay);
      window.removeEventListener("scroll", onLay, true);
    };
  }, [versionMenuOpen, layoutVersionMenu, versions.length]);

  const refreshAll = useCallback(async () => {
    setError(null);
    setNotice(null);
    const [draftRes, versionsRes] = await Promise.all([
      fetch("/api/admin/site-config/draft").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/admin/site-config/versions?limit=50").then((r) => (r.ok ? r.json() : null)),
    ]);
    if (!draftRes?.config || !draftRes?.versionId) throw new Error("draft_load_failed");
    setDraftVersionId(String(draftRes.versionId));
    setConfig(draftRes.config as SiteConfig);
    setVersions((versionsRes as VersionsResponse | null)?.versions ?? []);
    setSelectedBlockId((draftRes.config.pages?.home?.blocks?.[0]?.id as string | undefined) ?? null);
  }, []);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- initial draft load triggers controlled setState */
    void refreshAll().catch(() => {
      setError(copy(locale, "Impossible de charger le builder.", "Unable to load builder."));
    });
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [locale, refreshAll]);

  async function publishCurrentDraft() {
    if (!draftVersionId || !config) return;
    setPublishing(true);
    setError(null);
    setNotice(null);
    const saveResponse = await fetch(`/api/admin/site-config/versions/${draftVersionId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    });
    if (!saveResponse.ok) {
      setPublishing(false);
      const json = await saveResponse.json().catch(() => null);
      const reason = typeof json?.error === "string" ? json.error : "unknown";
      setError(
        copy(
          locale,
          `Publication impossible (enregistrement échoué: ${reason}).`,
          `Unable to publish (save failed: ${reason}).`,
        ),
      );
      return;
    }

    const response = await fetch(`/api/admin/site-config/versions/${draftVersionId}/publish`, { method: "POST" });
    setPublishing(false);
    if (!response.ok) {
      setError(copy(locale, "Publication impossible.", "Unable to publish."));
      return;
    }
    setNotice(copy(locale, "Publié. Le site public est à jour.", "Published. Public site is up to date."));
    await refreshAll();
  }

  async function rollbackTo(versionId: string, versionNumber: number) {
    setError(null);
    setNotice(null);
    const response = await fetch(`/api/admin/site-config/versions/${versionId}/rollback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        note: copy(locale, `Rollback vers v${versionNumber}`, `Rollback to v${versionNumber}`),
      }),
    });
    if (!response.ok) {
      setError(copy(locale, "Rollback impossible.", "Unable to rollback."));
      return;
    }
    setNotice(copy(locale, "Version restaurée et publiée.", "Version restored and published."));
    await refreshAll();
  }

  function setThemeColor(key: "primary" | "background" | "surface" | "foreground" | "accent" | "muted", value: string) {
    if (!config) return;
    setConfig({
      ...config,
      theme: {
        ...config.theme,
        colors: {
          ...config.theme.colors,
          [key]: value,
        },
      },
    });
  }

  function applyPalette(paletteId: string) {
    if (!config) return;
    const palette = THEME_PALETTES.find((p) => p.id === paletteId);
    if (!palette) return;
    setConfig({
      ...config,
      theme: {
        ...config.theme,
        colors: { ...palette.colors },
      },
    });
  }

  const palettesByCategory = useMemo(() => {
    const map = new Map<string, { label: string; items: typeof THEME_PALETTES }>();
    for (const p of THEME_PALETTES) {
      const label = copy(locale, p.category.labelFr, p.category.labelEn);
      const key = p.category.key;
      const existing = map.get(key);
      if (existing) {
        existing.items.push(p);
      } else {
        map.set(key, { label, items: [p] });
      }
    }
    const sortKey = (k: string) => {
      const order = ["ocean_pool", "light", "neutral", "nature", "tropical", "sunset", "luxury", "dark"];
      const idx = order.indexOf(k);
      return idx === -1 ? 999 : idx;
    };
    return Array.from(map.entries())
      .map(([key, v]) => ({ key, label: v.label, items: v.items }))
      .sort((a, b) => sortKey(a.key) - sortKey(b.key));
  }, [locale]);

  function moveBlock(id: string, dir: -1 | 1) {
    if (!config) return;
    const idx = config.pages.home.blocks.findIndex((b) => b.id === id);
    if (idx < 0) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= config.pages.home.blocks.length) return;
    const nextBlocks = config.pages.home.blocks.slice();
    const [it] = nextBlocks.splice(idx, 1);
    nextBlocks.splice(nextIdx, 0, it);
    setConfig({ ...config, pages: { ...config.pages, home: { ...config.pages.home, blocks: nextBlocks } } });
  }

  function addBlockSection(type: SiteBlock["type"]) {
    if (!config) return;
    const block = createDefaultBlock(type, config.pages.home.blocks);
    const nextBlocks = [...config.pages.home.blocks, block];
    setConfig({
      ...config,
      pages: { ...config.pages, home: { ...config.pages.home, blocks: nextBlocks } },
    });
    setSelectedBlockId(block.id);
  }

  function removeBlockSection(id: string) {
    if (!config) return;
    const idx = config.pages.home.blocks.findIndex((b) => b.id === id);
    if (idx < 0) return;
    const nextBlocks = config.pages.home.blocks.filter((b) => b.id !== id);
    setConfig({
      ...config,
      pages: { ...config.pages, home: { ...config.pages.home, blocks: nextBlocks } },
    });
    if (selectedBlockId === id) {
      const nextSel = nextBlocks[idx] ?? nextBlocks[idx - 1] ?? null;
      setSelectedBlockId(nextSel?.id ?? null);
    }
  }

  function openBlockInContentEditor(blockId: string) {
    setSelectedBlockId(blockId);
    setActiveTab("content");
  }

  function replaceBlockAt(blockId: string, nextBlock: SiteBlock) {
    if (!config) return;
    const idx = config.pages.home.blocks.findIndex((b) => b.id === blockId);
    if (idx < 0) return;
    const nextBlocks = config.pages.home.blocks.slice();
    nextBlocks[idx] = nextBlock;
    setConfig({ ...config, pages: { ...config.pages, home: { ...config.pages.home, blocks: nextBlocks } } });
  }

  function updateHero(field: "title" | "subtitle", localeKey: AppLocale, value: string) {
    if (!config) return;
    const preferId = selectedBlockId;
    let idx = -1;
    if (preferId) {
      idx = config.pages.home.blocks.findIndex((b) => b.id === preferId && b.type === "home.hero");
    }
    if (idx < 0) {
      idx = config.pages.home.blocks.findIndex((b) => b.type === "home.hero");
    }
    if (idx < 0) return;
    const hero = config.pages.home.blocks[idx] as Extract<SiteBlock, { type: "home.hero" }>;
    const nextHero = {
      ...hero,
      [field]: { ...hero[field], [localeKey]: value },
    };
    const nextBlocks = config.pages.home.blocks.slice();
    nextBlocks[idx] = nextHero;
    setConfig({ ...config, pages: { ...config.pages, home: { ...config.pages.home, blocks: nextBlocks } } });
  }

  function setAsset(key: "logoPath" | "faviconPath" | "homeHeroImagePath" | "aiAgentAvatarPath", value: string) {
    if (!config) return;
    setConfig({
      ...config,
      assets: {
        ...(config.assets ?? {}),
        [key]: value.trim() || undefined,
      },
    });
  }

  function setAiName(localeKey: AppLocale, value: string) {
    if (!config) return;
    setConfig({
      ...config,
      ai: {
        ...(config.ai ?? {}),
        name: {
          fr: config.ai?.name?.fr ?? "",
          en: config.ai?.name?.en ?? "",
          [localeKey]: value,
        },
      },
    });
  }

  async function uploadImageToAzure(params: {
    purpose: "home_hero" | "ai_avatar";
    file: File;
  }): Promise<{ ok: true; publicUrl: string } | { ok: false; error: string }> {
    const contentType = params.file.type;
    if (!["image/png", "image/jpeg", "image/webp"].includes(contentType)) {
      return { ok: false, error: copy(locale, "Format non supporté (PNG/JPG/WebP).", "Unsupported format (PNG/JPG/WebP).") };
    }
    if (params.file.size > 6 * 1024 * 1024) {
      return { ok: false, error: copy(locale, "Fichier trop lourd (max 6 Mo).", "File too large (max 6 MB).") };
    }

    const fd = new FormData();
    fd.append("purpose", params.purpose);
    fd.append("file", params.file);

    const uploadRes = await fetch("/api/admin/assets/upload", { method: "POST", body: fd });
    const uploadJson = await uploadRes.json().catch(() => null);
    if (!uploadRes.ok || !uploadJson?.publicUrl) {
      const code = uploadJson && typeof uploadJson === "object" && "error" in uploadJson ? uploadJson.error : null;
      if (code === "file_too_large") {
        return { ok: false, error: copy(locale, "Fichier trop lourd (max 6 Mo).", "File too large (max 6 MB).") };
      }
      if (code === "unsupported_content_type") {
        return {
          ok: false,
          error: copy(locale, "Format non supporté (PNG/JPG/WebP).", "Unsupported format (PNG/JPG/WebP)."),
        };
      }
      return { ok: false, error: copy(locale, "Upload échoué.", "Upload failed.") };
    }

    return { ok: true, publicUrl: String(uploadJson.publicUrl) };
  }

  async function applyAi() {
    if (!aiInstruction.trim()) return;
    setAiApplying(true);
    setError(null);
    setNotice(null);
    const response = await fetch("/api/admin/site-config/ai/patch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ instruction: aiInstruction }),
    });
    setAiApplying(false);
    const json = await response.json().catch(() => null);
    if (!response.ok || !json?.nextConfig) {
      const reason = typeof json?.error === "string" ? json.error : "unknown";
      setError(
        copy(
          locale,
          `IA : modification refusée ou invalide (${reason}).`,
          `AI: change rejected or invalid (${reason}).`,
        ),
      );
      return;
    }
    setConfig(json.nextConfig as SiteConfig);
    setNotice(copy(locale, "IA : brouillon mis à jour. Pensez à publier.", "AI: draft updated. Remember to publish."));
  }

  const currentVersionLabel = useMemo(() => {
    const draft = draftVersionId ? versions.find((v) => v.id === draftVersionId) : null;
    return draft ? `v${draft.version}` : "—";
  }, [draftVersionId, versions]);

  return (
    <div className="relative flex h-full min-h-0 w-full min-w-0 flex-1 flex-col">
      <h1 className="sr-only">{pageTitle}</h1>

      <div className="shrink-0 space-y-2">
        {error ? (
          <p className="rounded-2xl border border-red-500/20 bg-red-500/10 px-5 py-4 text-sm leading-relaxed text-red-800 dark:text-red-200">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-5 py-4 text-sm leading-relaxed text-emerald-900 dark:text-emerald-200">
            {notice}
          </p>
        ) : null}
      </div>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-1 xl:flex-row xl:items-stretch xl:gap-3 2xl:gap-4">
        <div className="flex min-h-0 min-w-0 flex-1 basis-0 flex-col gap-1 xl:min-h-0">
          <div className="flex shrink-0 flex-wrap items-center gap-x-1.5 gap-y-1.5 sm:gap-2">
            <h2
              className="shrink-0 text-[0.65rem] font-bold uppercase tracking-wider text-foreground/70 sm:text-[0.7rem]"
              title={copy(
                locale,
                "Clic sur une zone pour l’éditer dans le panneau de droite.",
                "Click a block to edit it in the right panel.",
              )}
            >
              {copy(locale, "Aperçu", "Preview")}
            </h2>
            <div
              className="flex min-w-0 flex-1 gap-1 overflow-x-auto overflow-y-hidden [-ms-overflow-style:none] [scrollbar-width:thin]"
              aria-label={copy(locale, "Sections de la page d’accueil", "Homepage sections")}
            >
              {blocks.map((b) => {
                const selected = selectedBlockId === b.id;
                return (
                  <div
                    key={b.id}
                    className={cn(
                      "flex shrink-0 items-stretch gap-0 rounded-md border transition-colors",
                      selected
                        ? "border-primary/45 bg-primary/[0.07] ring-1 ring-primary/30"
                        : "border-foreground/12 bg-background/90 hover:border-foreground/22",
                    )}
                  >
                    <button
                      type="button"
                      title={`${blockDescription(locale, b)} — ${copy(locale, "Clic pour sélectionner", "Click to select")}`}
                      className="max-w-[8.5rem] truncate px-1.5 py-0.5 text-left text-[0.65rem] font-semibold leading-tight text-foreground sm:max-w-[10.5rem] sm:px-2 sm:py-1 sm:text-xs"
                      onClick={() => setSelectedBlockId(b.id)}
                    >
                      {labelForBlock(locale, b)}
                    </button>
                    <div className="flex border-l border-foreground/10">
                      <Button
                        variant="ghost"
                        type="button"
                        className="h-6 min-h-6 w-6 shrink-0 rounded-none rounded-l-none p-0 text-[0.65rem] leading-none sm:h-7 sm:min-h-7 sm:w-7"
                        aria-label={copy(locale, "Monter la section", "Move section up")}
                        onClick={() => moveBlock(b.id, -1)}
                      >
                        <span aria-hidden>{"\u2191"}</span>
                      </Button>
                      <Button
                        variant="ghost"
                        type="button"
                        className="h-6 min-h-6 w-6 shrink-0 rounded-none p-0 text-[0.65rem] leading-none sm:h-7 sm:min-h-7 sm:w-7"
                        aria-label={copy(locale, "Descendre la section", "Move section down")}
                        onClick={() => moveBlock(b.id, 1)}
                      >
                        <span aria-hidden>{"\u2193"}</span>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
            <SegmentedControl
              size="compact"
              value={mode}
              onChange={setMode}
              className="shrink-0 basis-full sm:basis-auto sm:min-w-[10.5rem]"
              options={[
                { value: "edit", label: copy(locale, "Éditeur", "Editor") },
                { value: "ai", label: copy(locale, "IA", "AI") },
              ]}
            />
          </div>

          <div
            className={cn(
              "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden",
              "rounded-[1.25rem] border-2 border-foreground/10",
              "bg-gradient-to-b from-foreground/[0.02] to-transparent dark:from-white/[0.03]",
              "p-1 sm:p-1.5 lg:p-2",
            )}
          >
            <div
              className={cn(
                "flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-y-contain",
                "min-h-[calc(100dvh-3.5rem-4.5rem)] sm:min-h-[calc(100dvh-3.5rem-3.75rem)]",
                "xl:min-h-[calc(100dvh-3.5rem-3rem)] 2xl:min-h-[calc(100dvh-3.5rem-2.5rem)]",
              )}
            >
              <div className="w-full min-w-0 shrink-0 rounded-lg shadow-[0_32px_64px_-24px_rgba(15,23,42,0.35)] ring-1 ring-foreground/10">
                {config ? (
                  <div
                    className="relative overflow-x-hidden"
                    style={{
                      ...(siteThemeToCssVars(config) as unknown as CSSProperties),
                      backgroundColor: "var(--background)",
                      color: "var(--foreground)",
                      backgroundImage: "none",
                      isolation: "isolate",
                    }}
                  >
                    {config.pages.home.blocks.map((b) => (
                      <div
                        key={b.id}
                        className={cn(
                          "cursor-pointer transition-[box-shadow] duration-200",
                          selectedBlockId === b.id
                            ? "ring-4 ring-inset ring-primary/35"
                            : "hover:ring-2 hover:ring-inset hover:ring-foreground/10",
                        )}
                        onClick={() => setSelectedBlockId(b.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedBlockId(b.id);
                          }
                        }}
                      >
                        <BlockRenderer block={b} locale={locale} assets={config.assets} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-10 text-center text-sm text-foreground/65">
                    {copy(locale, "Chargement de l’aperçu…", "Loading preview…")}
                  </div>
                )}
              </div>

              <details className="group mt-3 shrink-0 rounded-lg border border-foreground/10 bg-background/40 open:bg-background/60 dark:bg-white/[0.02]">
                <summary className="cursor-pointer list-none px-4 py-2.5 text-xs font-semibold text-foreground outline-none ring-inset marker:content-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:px-5 sm:text-sm">
                  <span className="flex items-center justify-between gap-3">
                    {copy(locale, "Historique des versions", "Version history")}
                    <span className="text-xs font-normal text-foreground/55">
                      {versions.length}{" "}
                      {copy(locale, "entrées", "entries")}
                    </span>
                  </span>
                </summary>
                <div className="max-h-72 space-y-3 overflow-y-auto border-t border-foreground/10 px-5 py-4 sm:px-6">
                  {versions.slice(0, 20).map((v) => (
                    <div
                      key={v.id}
                      className="flex flex-col gap-3 rounded-xl border border-foreground/10 bg-background/80 p-4 sm:flex-row sm:items-center sm:justify-between dark:bg-white/[0.03]"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="text-sm font-semibold">
                          {copy(locale, "Version", "Version")} {v.version}
                          <span className="ml-2 font-normal text-foreground/60">({v.status})</span>
                        </div>
                        <div className="text-sm text-foreground/65">{v.note || "—"}</div>
                      </div>
                      <Button
                        variant="secondary"
                        type="button"
                        className="h-11 shrink-0 rounded-xl px-4"
                        onClick={() => rollbackTo(v.id, v.version)}
                      >
                        {copy(locale, "Restaurer", "Restore")}
                      </Button>
                    </div>
                  ))}
                </div>
              </details>
            </div>
          </div>
        </div>

        <aside
          className={cn(
            "flex min-h-0 w-full shrink-0 flex-col overflow-hidden",
            "max-h-[min(44vh,28rem)] sm:max-h-[min(46vh,32rem)]",
            "xl:max-h-none xl:w-[min(100%,24rem)] 2xl:w-[26rem]",
          )}
        >
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-y-contain">
            <div className="rounded-2xl border border-foreground/10 bg-background/95 p-4 shadow-sm dark:bg-white/[0.03] sm:p-5 lg:p-6">
            {mode === "ai" ? (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">{copy(locale, "Assistant IA", "AI assistant")}</h2>
                  <p className="mt-3 text-sm leading-relaxed text-foreground/70">
                    {copy(
                      locale,
                      "Décrivez le résultat souhaité. L’IA propose une mise à jour du brouillon, validée par le serveur.",
                      "Describe the desired outcome. The AI proposes a server-validated draft update.",
                    )}
                  </p>
                </div>
                <textarea
                  className="min-h-40 w-full resize-y rounded-2xl border border-foreground/15 bg-background px-4 py-3 text-base leading-relaxed"
                  value={aiInstruction}
                  onChange={(e) => setAiInstruction(e.target.value)}
                  placeholder={copy(
                    locale,
                    "Exemple : thème plus sombre, hero plus court, texte d’accueil plus chaleureux.",
                    "e.g. Darker theme, shorter hero, warmer welcome copy.",
                  )}
                />
                <Button className="min-h-12 w-full rounded-xl text-base" type="button" onClick={applyAi} disabled={aiApplying}>
                  {aiApplying ? copy(locale, "Application…", "Applying…") : copy(locale, "Appliquer au brouillon", "Apply to draft")}
                </Button>
                <p className="text-sm leading-relaxed text-foreground/60">
                  {copy(
                    locale,
                    "Après une modification, enregistrez puis publiez pour la rendre visible sur le site public.",
                    "After changes, save and publish to make them visible on the public site.",
                  )}
                </p>
              </div>
            ) : (
              <div className="space-y-8">
                <SegmentedControl
                  value={activeTab}
                  onChange={setActiveTab}
                  className="flex w-full flex-col gap-1 sm:flex-row"
                  options={[
                    { value: "content", label: copy(locale, "Textes & médias", "Copy & media") },
                    { value: "theme", label: copy(locale, "Couleurs", "Colors") },
                    { value: "structure", label: copy(locale, "Structure", "Structure") },
                  ]}
                />

                {activeTab === "theme" ? (
                  <div className="space-y-8">
                    <div>
                      <h3 className="text-base font-semibold">{copy(locale, "Thèmes prêts à l’emploi", "Ready-made themes")}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-foreground/65">
                        {copy(locale, "Une palette applique tout le jeu de couleurs en un clic.", "A palette applies the full color set in one click.")}
                      </p>
                    </div>
                    <div className="space-y-8">
                      {palettesByCategory.map((cat) => (
                        <div key={cat.key} className="space-y-4">
                          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground/50">
                            {cat.label}
                          </div>
                          <div className="grid gap-3 sm:grid-cols-2">
                            {cat.items
                              .slice()
                              .sort((a, b) => (a.tone === b.tone ? 0 : a.tone === "light" ? -1 : 1))
                              .map((p) => {
                                const name = copy(locale, p.nameFr, p.nameEn);
                                const toneLabel =
                                  p.tone === "light" ? copy(locale, "Clair", "Light") : copy(locale, "Sombre", "Dark");
                                return (
                                  <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => applyPalette(p.id)}
                                    className="flex flex-col gap-3 rounded-2xl border border-foreground/10 bg-background p-4 text-left transition-colors hover:border-foreground/20 hover:bg-foreground/[0.02] dark:hover:bg-white/[0.04]"
                                  >
                                    <div className="min-w-0">
                                      <div className="break-words text-sm font-semibold leading-snug">{name}</div>
                                      <div className="mt-1 text-xs text-foreground/60">{toneLabel}</div>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5" aria-hidden>
                                      {(
                                        [
                                          p.colors.primary,
                                          p.colors.accent,
                                          p.colors.background,
                                          p.colors.surface,
                                          p.colors.foreground,
                                        ] as const
                                      ).map((c, idx) => (
                                        <span
                                          key={`${p.id}-${idx}-${c}`}
                                          className="inline-block size-4 shrink-0 rounded-full ring-1 ring-foreground/15"
                                          style={{ background: c }}
                                        />
                                      ))}
                                    </div>
                                  </button>
                                );
                              })}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-5 border-t border-foreground/10 pt-8">
                      <h3 className="text-base font-semibold">{copy(locale, "Affiner les couleurs", "Fine-tune colors")}</h3>
                      <div className="space-y-4">
                        <ColorField
                          locale={locale}
                          label={copy(locale, "Couleur principale", "Primary")}
                          hint={copy(locale, "Boutons et liens mis en avant.", "Buttons and key links.")}
                          value={config?.theme.colors.primary ?? ""}
                          onChange={(v) => setThemeColor("primary", v)}
                        />
                        <ColorField
                          locale={locale}
                          label={copy(locale, "Texte sur bouton principal", "Text on primary")}
                          value={config?.theme.colors.primaryForeground ?? ""}
                          onChange={(v) =>
                            setConfig((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    theme: {
                                      ...prev.theme,
                                      colors: { ...prev.theme.colors, primaryForeground: v },
                                    },
                                  }
                                : prev,
                            )
                          }
                        />
                        <ColorField
                          locale={locale}
                          label={copy(locale, "Arrière-plan", "Background")}
                          value={config?.theme.colors.background ?? ""}
                          onChange={(v) => setThemeColor("background", v)}
                        />
                        <ColorField
                          locale={locale}
                          label={copy(locale, "Surfaces (cartes)", "Surfaces (cards)")}
                          value={config?.theme.colors.surface ?? ""}
                          onChange={(v) => setThemeColor("surface", v)}
                        />
                        <ColorField
                          locale={locale}
                          label={copy(locale, "Texte principal", "Body text")}
                          value={config?.theme.colors.foreground ?? ""}
                          onChange={(v) => setThemeColor("foreground", v)}
                        />
                        <ColorField
                          locale={locale}
                          label={copy(locale, "Accent", "Accent")}
                          value={config?.theme.colors.accent ?? ""}
                          onChange={(v) => setThemeColor("accent", v)}
                        />
                        <ColorField
                          locale={locale}
                          label={copy(locale, "Couleur atténuée", "Muted")}
                          value={config?.theme.colors.muted ?? ""}
                          onChange={(v) => setThemeColor("muted", v)}
                        />
                      </div>
                    </div>
                  </div>
                ) : activeTab === "content" ? (
                  <div className="space-y-12">
                    {assetUploadError ? (
                      <p className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-800 dark:text-red-200">
                        {assetUploadError}
                      </p>
                    ) : null}

                    <section className="space-y-4">
                      <h3 className="text-base font-semibold">{copy(locale, "Logo du site", "Site logo")}</h3>
                      <p className="text-sm leading-relaxed text-foreground/70">
                        {copy(locale, "Fichier affiché dans l’en-tête du site.", "File shown in the site header.")}
                      </p>
                      <textarea
                        rows={2}
                        className="w-full resize-y rounded-2xl border border-foreground/15 bg-background px-4 py-3 text-sm leading-relaxed"
                        value={config?.assets?.logoPath ?? ""}
                        onChange={(e) => setAsset("logoPath", e.target.value)}
                        placeholder="/logo.png"
                        spellCheck={false}
                      />
                    </section>

                    <ImageAssetCard
                      locale={locale}
                      title={copy(locale, "Photo de la bannière", "Banner photo")}
                      description={copy(
                        locale,
                        "Grande image à droite du texte d’accueil.",
                        "Large image beside the welcome text.",
                      )}
                      value={config?.assets?.homeHeroImagePath ?? ""}
                      onUrlChange={(v) => setAsset("homeHeroImagePath", v)}
                      uploadPurpose="home_hero"
                      busy={assetUploadBusy === "homeHeroImagePath"}
                      aspectClass="aspect-[16/10] max-w-md"
                      onPickFile={(file) => {
                        setAssetUploadError(null);
                        setAssetUploadBusy("homeHeroImagePath");
                        uploadImageToAzure({ purpose: "home_hero", file })
                          .then((out) => {
                            if (!out.ok) {
                              setAssetUploadError(out.error);
                              return;
                            }
                            setAsset("homeHeroImagePath", out.publicUrl);
                          })
                          .catch(() => setAssetUploadError(copy(locale, "Erreur réseau.", "Network error.")))
                          .finally(() => setAssetUploadBusy(null));
                      }}
                    />

                    <ImageAssetCard
                      locale={locale}
                      title={copy(locale, "Photo de l’assistant", "Assistant photo")}
                      description={copy(
                        locale,
                        "Avatar utilisé dans la fenêtre de chat sur le site.",
                        "Avatar used in the on-site chat widget.",
                      )}
                      value={config?.assets?.aiAgentAvatarPath ?? ""}
                      onUrlChange={(v) => setAsset("aiAgentAvatarPath", v)}
                      uploadPurpose="ai_avatar"
                      busy={assetUploadBusy === "aiAgentAvatarPath"}
                      aspectClass="aspect-square max-w-[220px]"
                      onPickFile={(file) => {
                        setAssetUploadError(null);
                        setAssetUploadBusy("aiAgentAvatarPath");
                        uploadImageToAzure({ purpose: "ai_avatar", file })
                          .then((out) => {
                            if (!out.ok) {
                              setAssetUploadError(out.error);
                              return;
                            }
                            setAsset("aiAgentAvatarPath", out.publicUrl);
                          })
                          .catch(() => setAssetUploadError(copy(locale, "Erreur réseau.", "Network error.")))
                          .finally(() => setAssetUploadBusy(null));
                      }}
                    />

                    <section className="space-y-5 rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-6 dark:bg-white/[0.02]">
                      <h3 className="text-base font-semibold">{copy(locale, "Nom de l’assistant", "Assistant name")}</h3>
                      <div className="space-y-5">
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-foreground" htmlFor="ai-name-fr">
                            {copy(locale, "Français", "French")}
                          </label>
                          <input
                            id="ai-name-fr"
                            className="h-12 w-full rounded-xl border border-foreground/15 bg-background px-4 text-base"
                            value={config?.ai?.name?.fr ?? ""}
                            onChange={(e) => setAiName("fr", e.target.value)}
                            placeholder="Sophie"
                            autoComplete="off"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-foreground" htmlFor="ai-name-en">
                            {copy(locale, "English", "English")}
                          </label>
                          <input
                            id="ai-name-en"
                            className="h-12 w-full rounded-xl border border-foreground/15 bg-background px-4 text-base"
                            value={config?.ai?.name?.en ?? ""}
                            onChange={(e) => setAiName("en", e.target.value)}
                            placeholder="Sophie"
                            autoComplete="off"
                          />
                        </div>
                      </div>
                    </section>

                    {!selectedBlock ? (
                      <p className="rounded-2xl border border-dashed border-foreground/15 bg-foreground/[0.02] px-5 py-6 text-sm leading-relaxed text-foreground/70 dark:bg-white/[0.02]">
                        {copy(
                          locale,
                          "Sélectionnez une section dans l’aperçu ou les cartes au-dessus pour modifier son contenu ici.",
                          "Select a section in the preview or the chips above to edit its content here.",
                        )}
                      </p>
                    ) : selectedBlock.type === "home.hero" ? (
                      <section className="space-y-6 border-t border-foreground/10 pt-10">
                        <div>
                          <h3 className="text-base font-semibold">{copy(locale, "Textes de la bannière", "Banner text")}</h3>
                          <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                            {copy(
                              locale,
                              "Visibles sur la page d’accueil publique.",
                              "Shown on the public homepage.",
                            )}
                          </p>
                        </div>
                        <div className="space-y-6">
                          <div className="space-y-2">
                            <label className="text-sm font-medium" htmlFor="hero-title-fr">
                              {copy(locale, "Titre (français)", "Title (French)")}
                            </label>
                            <input
                              id="hero-title-fr"
                              className="h-12 w-full rounded-xl border border-foreground/15 bg-background px-4 text-base"
                              value={selectedBlock.title.fr ?? ""}
                              onChange={(e) => updateHero("title", "fr", e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-medium" htmlFor="hero-title-en">
                              {copy(locale, "Titre (anglais)", "Title (English)")}
                            </label>
                            <input
                              id="hero-title-en"
                              className="h-12 w-full rounded-xl border border-foreground/15 bg-background px-4 text-base"
                              value={selectedBlock.title.en ?? ""}
                              onChange={(e) => updateHero("title", "en", e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-medium" htmlFor="hero-sub-fr">
                              {copy(locale, "Sous-titre (français)", "Subtitle (French)")}
                            </label>
                            <textarea
                              id="hero-sub-fr"
                              className="min-h-28 w-full rounded-xl border border-foreground/15 bg-background px-4 py-3 text-base leading-relaxed"
                              value={selectedBlock.subtitle.fr ?? ""}
                              onChange={(e) => updateHero("subtitle", "fr", e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-medium" htmlFor="hero-sub-en">
                              {copy(locale, "Sous-titre (anglais)", "Subtitle (English)")}
                            </label>
                            <textarea
                              id="hero-sub-en"
                              className="min-h-28 w-full rounded-xl border border-foreground/15 bg-background px-4 py-3 text-base leading-relaxed"
                              value={selectedBlock.subtitle.en ?? ""}
                              onChange={(e) => updateHero("subtitle", "en", e.target.value)}
                            />
                          </div>
                        </div>
                      </section>
                    ) : selectedBlock.type === "home.features" ? (
                      <section className="space-y-6 border-t border-foreground/10 pt-10">
                        <div>
                          <h3 className="text-base font-semibold">{copy(locale, "Cartes d’arguments", "Highlight cards")}</h3>
                          <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                            {copy(locale, "Jusqu’à 12 cartes. Au moins une carte est requise.", "Up to 12 cards. At least one card is required.")}
                          </p>
                        </div>
                        <div className="space-y-5">
                          {selectedBlock.items.map((it, itemIdx) => (
                            <div
                              key={it.id}
                              className="space-y-4 rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-4 dark:bg-white/[0.02]"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-sm font-semibold text-foreground">
                                  {copy(locale, "Carte", "Card")} {itemIdx + 1}
                                </span>
                                {selectedBlock.items.length > 1 ? (
                                  <Button
                                    variant="ghost"
                                    type="button"
                                    className="h-9 text-xs text-red-700 hover:bg-red-500/10 hover:text-red-800 dark:text-red-300 dark:hover:text-red-200"
                                    onClick={() => {
                                      replaceBlockAt(selectedBlock.id, {
                                        ...selectedBlock,
                                        items: selectedBlock.items.filter((x) => x.id !== it.id),
                                      });
                                    }}
                                  >
                                    {copy(locale, "Retirer la carte", "Remove card")}
                                  </Button>
                                ) : null}
                              </div>
                              <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                  <label className="text-xs font-medium text-foreground/80">
                                    {copy(locale, "Titre (FR)", "Title (FR)")}
                                  </label>
                                  <input
                                    className="h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm"
                                    value={it.title.fr}
                                    onChange={(e) =>
                                      replaceBlockAt(selectedBlock.id, {
                                        ...selectedBlock,
                                        items: selectedBlock.items.map((row) =>
                                          row.id === it.id
                                            ? { ...row, title: { ...row.title, fr: e.target.value } }
                                            : row,
                                        ),
                                      })
                                    }
                                  />
                                </div>
                                <div className="space-y-2">
                                  <label className="text-xs font-medium text-foreground/80">
                                    {copy(locale, "Titre (EN)", "Title (EN)")}
                                  </label>
                                  <input
                                    className="h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm"
                                    value={it.title.en}
                                    onChange={(e) =>
                                      replaceBlockAt(selectedBlock.id, {
                                        ...selectedBlock,
                                        items: selectedBlock.items.map((row) =>
                                          row.id === it.id
                                            ? { ...row, title: { ...row.title, en: e.target.value } }
                                            : row,
                                        ),
                                      })
                                    }
                                  />
                                </div>
                              </div>
                              <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                  <label className="text-xs font-medium text-foreground/80">
                                    {copy(locale, "Texte (FR)", "Text (FR)")}
                                  </label>
                                  <textarea
                                    rows={3}
                                    className="w-full rounded-xl border border-foreground/15 bg-background px-3 py-2 text-sm leading-relaxed"
                                    value={it.text.fr}
                                    onChange={(e) =>
                                      replaceBlockAt(selectedBlock.id, {
                                        ...selectedBlock,
                                        items: selectedBlock.items.map((row) =>
                                          row.id === it.id
                                            ? { ...row, text: { ...row.text, fr: e.target.value } }
                                            : row,
                                        ),
                                      })
                                    }
                                  />
                                </div>
                                <div className="space-y-2">
                                  <label className="text-xs font-medium text-foreground/80">
                                    {copy(locale, "Texte (EN)", "Text (EN)")}
                                  </label>
                                  <textarea
                                    rows={3}
                                    className="w-full rounded-xl border border-foreground/15 bg-background px-3 py-2 text-sm leading-relaxed"
                                    value={it.text.en}
                                    onChange={(e) =>
                                      replaceBlockAt(selectedBlock.id, {
                                        ...selectedBlock,
                                        items: selectedBlock.items.map((row) =>
                                          row.id === it.id
                                            ? { ...row, text: { ...row.text, en: e.target.value } }
                                            : row,
                                        ),
                                      })
                                    }
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                        {selectedBlock.items.length < 12 ? (
                          <Button
                            variant="secondary"
                            type="button"
                            className="min-h-10 w-full rounded-xl text-sm"
                            onClick={() => {
                              replaceBlockAt(selectedBlock.id, {
                                ...selectedBlock,
                                items: [
                                  ...selectedBlock.items,
                                  {
                                    id: `item-${crypto.randomUUID().slice(0, 10)}`,
                                    title: { fr: copy(locale, "Nouveau", "New"), en: copy(locale, "Nouveau", "New") },
                                    text: {
                                      fr: copy(locale, "Description.", "Description."),
                                      en: copy(locale, "Description.", "Description."),
                                    },
                                  },
                                ],
                              });
                            }}
                          >
                            {copy(locale, "Ajouter une carte", "Add card")}
                          </Button>
                        ) : null}
                      </section>
                    ) : selectedBlock.type === "home.cta" ? (
                      <section className="space-y-6 border-t border-foreground/10 pt-10">
                        <div>
                          <h3 className="text-base font-semibold">{copy(locale, "Appel à l’action", "Call-to-action")}</h3>
                          <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                            {copy(
                              locale,
                              "Chemins du site sans préfixe de langue (répété pour le français et l’anglais si les URLs diffèrent).",
                              "Site paths without the locale prefix (set FR and EN when URLs differ).",
                            )}
                          </p>
                        </div>
                        <div className="space-y-4">
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                              <label className="text-xs font-medium">{copy(locale, "Titre (FR)", "Title (FR)")}</label>
                              <input
                                className="h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm"
                                value={selectedBlock.title.fr}
                                onChange={(e) =>
                                  replaceBlockAt(selectedBlock.id, {
                                    ...selectedBlock,
                                    title: { ...selectedBlock.title, fr: e.target.value },
                                  })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-xs font-medium">{copy(locale, "Titre (EN)", "Title (EN)")}</label>
                              <input
                                className="h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm"
                                value={selectedBlock.title.en}
                                onChange={(e) =>
                                  replaceBlockAt(selectedBlock.id, {
                                    ...selectedBlock,
                                    title: { ...selectedBlock.title, en: e.target.value },
                                  })
                                }
                              />
                            </div>
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                              <label className="text-xs font-medium">{copy(locale, "Description (FR)", "Description (FR)")}</label>
                              <textarea
                                rows={2}
                                className="w-full rounded-xl border border-foreground/15 bg-background px-3 py-2 text-sm"
                                value={selectedBlock.description?.fr ?? ""}
                                onChange={(e) =>
                                  replaceBlockAt(selectedBlock.id, {
                                    ...selectedBlock,
                                    description: { fr: e.target.value, en: selectedBlock.description?.en ?? "" },
                                  })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-xs font-medium">{copy(locale, "Description (EN)", "Description (EN)")}</label>
                              <textarea
                                rows={2}
                                className="w-full rounded-xl border border-foreground/15 bg-background px-3 py-2 text-sm"
                                value={selectedBlock.description?.en ?? ""}
                                onChange={(e) =>
                                  replaceBlockAt(selectedBlock.id, {
                                    ...selectedBlock,
                                    description: { fr: selectedBlock.description?.fr ?? "", en: e.target.value },
                                  })
                                }
                              />
                            </div>
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                              <label className="text-xs font-medium">{copy(locale, "Bouton principal (FR)", "Primary label (FR)")}</label>
                              <input
                                className="h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm"
                                value={selectedBlock.primaryLabel.fr}
                                onChange={(e) =>
                                  replaceBlockAt(selectedBlock.id, {
                                    ...selectedBlock,
                                    primaryLabel: { ...selectedBlock.primaryLabel, fr: e.target.value },
                                  })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-xs font-medium">{copy(locale, "Bouton principal (EN)", "Primary label (EN)")}</label>
                              <input
                                className="h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm"
                                value={selectedBlock.primaryLabel.en}
                                onChange={(e) =>
                                  replaceBlockAt(selectedBlock.id, {
                                    ...selectedBlock,
                                    primaryLabel: { ...selectedBlock.primaryLabel, en: e.target.value },
                                  })
                                }
                              />
                            </div>
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                              <label className="text-xs font-medium">{copy(locale, "Lien principal FR", "Primary path FR")}</label>
                              <input
                                className="h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 font-mono text-sm"
                                value={selectedBlock.primaryHref.fr}
                                onChange={(e) =>
                                  replaceBlockAt(selectedBlock.id, {
                                    ...selectedBlock,
                                    primaryHref: { ...selectedBlock.primaryHref, fr: e.target.value },
                                  })
                                }
                                spellCheck={false}
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-xs font-medium">{copy(locale, "Lien principal EN", "Primary path EN")}</label>
                              <input
                                className="h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 font-mono text-sm"
                                value={selectedBlock.primaryHref.en}
                                onChange={(e) =>
                                  replaceBlockAt(selectedBlock.id, {
                                    ...selectedBlock,
                                    primaryHref: { ...selectedBlock.primaryHref, en: e.target.value },
                                  })
                                }
                                spellCheck={false}
                              />
                            </div>
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                              <label className="text-xs font-medium">{copy(locale, "2e bouton (FR)", "Second label (FR)")}</label>
                              <input
                                className="h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm"
                                value={selectedBlock.secondaryLabel?.fr ?? ""}
                                onChange={(e) => {
                                  const fr = e.target.value;
                                  const en = selectedBlock.secondaryLabel?.en ?? "";
                                  const href = selectedBlock.secondaryHref ?? { fr: "/services", en: "/services" };
                                  if (!fr.trim() && !en.trim()) {
                                    replaceBlockAt(selectedBlock.id, {
                                      ...selectedBlock,
                                      secondaryLabel: undefined,
                                      secondaryHref: undefined,
                                    });
                                    return;
                                  }
                                  replaceBlockAt(selectedBlock.id, {
                                    ...selectedBlock,
                                    secondaryLabel: { fr: fr || " ", en: en || fr || " " },
                                    secondaryHref: href,
                                  });
                                }}
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-xs font-medium">{copy(locale, "2e bouton (EN)", "Second label (EN)")}</label>
                              <input
                                className="h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm"
                                value={selectedBlock.secondaryLabel?.en ?? ""}
                                onChange={(e) => {
                                  const en = e.target.value;
                                  const fr = selectedBlock.secondaryLabel?.fr ?? "";
                                  const href = selectedBlock.secondaryHref ?? { fr: "/services", en: "/services" };
                                  if (!fr.trim() && !en.trim()) {
                                    replaceBlockAt(selectedBlock.id, {
                                      ...selectedBlock,
                                      secondaryLabel: undefined,
                                      secondaryHref: undefined,
                                    });
                                    return;
                                  }
                                  replaceBlockAt(selectedBlock.id, {
                                    ...selectedBlock,
                                    secondaryLabel: { fr: fr || en || " ", en: en || " " },
                                    secondaryHref: href,
                                  });
                                }}
                              />
                            </div>
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                              <label className="text-xs font-medium">{copy(locale, "2e lien FR", "Second path FR")}</label>
                              <input
                                className="h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 font-mono text-sm"
                                value={selectedBlock.secondaryHref?.fr ?? ""}
                                onChange={(e) => {
                                  const p = e.target.value;
                                  const sl = selectedBlock.secondaryLabel;
                                  if (!sl) {
                                    replaceBlockAt(selectedBlock.id, {
                                      ...selectedBlock,
                                      secondaryLabel: { fr: " ", en: " " },
                                      secondaryHref: { fr: p || "/", en: selectedBlock.secondaryHref?.en || "/" },
                                    });
                                    return;
                                  }
                                  replaceBlockAt(selectedBlock.id, {
                                    ...selectedBlock,
                                    secondaryHref: {
                                      fr: p,
                                      en: selectedBlock.secondaryHref?.en ?? p,
                                    },
                                  });
                                }}
                                spellCheck={false}
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-xs font-medium">{copy(locale, "2e lien EN", "Second path EN")}</label>
                              <input
                                className="h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 font-mono text-sm"
                                value={selectedBlock.secondaryHref?.en ?? ""}
                                onChange={(e) => {
                                  const p = e.target.value;
                                  const sl = selectedBlock.secondaryLabel;
                                  if (!sl) {
                                    replaceBlockAt(selectedBlock.id, {
                                      ...selectedBlock,
                                      secondaryLabel: { fr: " ", en: " " },
                                      secondaryHref: { fr: selectedBlock.secondaryHref?.fr || "/", en: p || "/" },
                                    });
                                    return;
                                  }
                                  replaceBlockAt(selectedBlock.id, {
                                    ...selectedBlock,
                                    secondaryHref: {
                                      fr: selectedBlock.secondaryHref?.fr ?? p,
                                      en: p,
                                    },
                                  });
                                }}
                                spellCheck={false}
                              />
                            </div>
                          </div>
                        </div>
                      </section>
                    ) : selectedBlock.type === "home.prose" ? (
                      <section className="space-y-6 border-t border-foreground/10 pt-10">
                        <div>
                          <h3 className="text-base font-semibold">{copy(locale, "Bloc texte", "Text block")}</h3>
                          <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                            {copy(locale, "Sauts de ligne conservés à l’affichage.", "Line breaks are preserved on the site.")}
                          </p>
                        </div>
                        <div className="space-y-4">
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                              <label className="text-xs font-medium">{copy(locale, "Titre (FR)", "Title (FR)")}</label>
                              <input
                                className="h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm"
                                value={selectedBlock.title.fr}
                                onChange={(e) =>
                                  replaceBlockAt(selectedBlock.id, {
                                    ...selectedBlock,
                                    title: { ...selectedBlock.title, fr: e.target.value },
                                  })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-xs font-medium">{copy(locale, "Titre (EN)", "Title (EN)")}</label>
                              <input
                                className="h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm"
                                value={selectedBlock.title.en}
                                onChange={(e) =>
                                  replaceBlockAt(selectedBlock.id, {
                                    ...selectedBlock,
                                    title: { ...selectedBlock.title, en: e.target.value },
                                  })
                                }
                              />
                            </div>
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                              <label className="text-xs font-medium">{copy(locale, "Texte (FR)", "Body (FR)")}</label>
                              <textarea
                                rows={8}
                                className="w-full rounded-xl border border-foreground/15 bg-background px-3 py-2 text-sm leading-relaxed"
                                value={selectedBlock.body.fr}
                                onChange={(e) =>
                                  replaceBlockAt(selectedBlock.id, {
                                    ...selectedBlock,
                                    body: { ...selectedBlock.body, fr: e.target.value },
                                  })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-xs font-medium">{copy(locale, "Texte (EN)", "Body (EN)")}</label>
                              <textarea
                                rows={8}
                                className="w-full rounded-xl border border-foreground/15 bg-background px-3 py-2 text-sm leading-relaxed"
                                value={selectedBlock.body.en}
                                onChange={(e) =>
                                  replaceBlockAt(selectedBlock.id, {
                                    ...selectedBlock,
                                    body: { ...selectedBlock.body, en: e.target.value },
                                  })
                                }
                              />
                            </div>
                          </div>
                        </div>
                      </section>
                    ) : selectedBlock.type === "home.testimonials" ? (
                      <section className="space-y-6 border-t border-foreground/10 pt-10">
                        <div>
                          <h3 className="text-base font-semibold">{copy(locale, "Témoignages", "Testimonials")}</h3>
                          <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                            {copy(locale, "Jusqu’à 8 avis. La ligne « rôle » est optionnelle.", "Up to 8 quotes. The role line is optional.")}
                          </p>
                        </div>
                        <div className="space-y-5">
                          {selectedBlock.items.map((it, itemIdx) => (
                            <div
                              key={it.id}
                              className="space-y-3 rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-4 dark:bg-white/[0.02]"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-sm font-semibold">
                                  {copy(locale, "Témoignage", "Quote")} {itemIdx + 1}
                                </span>
                                {selectedBlock.items.length > 1 ? (
                                  <Button
                                    variant="ghost"
                                    type="button"
                                    className="h-9 text-xs text-red-700 hover:bg-red-500/10 hover:text-red-800 dark:text-red-300"
                                    onClick={() =>
                                      replaceBlockAt(selectedBlock.id, {
                                        ...selectedBlock,
                                        items: selectedBlock.items.filter((x) => x.id !== it.id),
                                      })
                                    }
                                  >
                                    {copy(locale, "Retirer", "Remove")}
                                  </Button>
                                ) : null}
                              </div>
                              <div className="grid gap-3 sm:grid-cols-2">
                                <textarea
                                  rows={2}
                                  className="w-full rounded-xl border border-foreground/15 bg-background px-3 py-2 text-sm"
                                  placeholder={copy(locale, "Citation (FR)", "Quote (FR)")}
                                  value={it.quote.fr}
                                  onChange={(e) =>
                                    replaceBlockAt(selectedBlock.id, {
                                      ...selectedBlock,
                                      items: selectedBlock.items.map((row) =>
                                        row.id === it.id ? { ...row, quote: { ...row.quote, fr: e.target.value } } : row,
                                      ),
                                    })
                                  }
                                />
                                <textarea
                                  rows={2}
                                  className="w-full rounded-xl border border-foreground/15 bg-background px-3 py-2 text-sm"
                                  placeholder={copy(locale, "Citation (EN)", "Quote (EN)")}
                                  value={it.quote.en}
                                  onChange={(e) =>
                                    replaceBlockAt(selectedBlock.id, {
                                      ...selectedBlock,
                                      items: selectedBlock.items.map((row) =>
                                        row.id === it.id ? { ...row, quote: { ...row.quote, en: e.target.value } } : row,
                                      ),
                                    })
                                  }
                                />
                              </div>
                              <div className="grid gap-3 sm:grid-cols-2">
                                <input
                                  className="h-10 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm"
                                  placeholder={copy(locale, "Auteur (FR)", "Author (FR)")}
                                  value={it.author.fr}
                                  onChange={(e) =>
                                    replaceBlockAt(selectedBlock.id, {
                                      ...selectedBlock,
                                      items: selectedBlock.items.map((row) =>
                                        row.id === it.id ? { ...row, author: { ...row.author, fr: e.target.value } } : row,
                                      ),
                                    })
                                  }
                                />
                                <input
                                  className="h-10 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm"
                                  placeholder={copy(locale, "Auteur (EN)", "Author (EN)")}
                                  value={it.author.en}
                                  onChange={(e) =>
                                    replaceBlockAt(selectedBlock.id, {
                                      ...selectedBlock,
                                      items: selectedBlock.items.map((row) =>
                                        row.id === it.id ? { ...row, author: { ...row.author, en: e.target.value } } : row,
                                      ),
                                    })
                                  }
                                />
                              </div>
                              <div className="grid gap-3 sm:grid-cols-2">
                                <input
                                  className="h-10 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm"
                                  placeholder={copy(locale, "Rôle (FR), optionnel", "Role (FR), optional")}
                                  value={it.role?.fr ?? ""}
                                  onChange={(e) => {
                                    const fr = e.target.value;
                                    const en = it.role?.en ?? "";
                                    const nextRole =
                                      fr.trim() || en.trim() ? { fr: fr || " ", en: en || fr || " " } : undefined;
                                    replaceBlockAt(selectedBlock.id, {
                                      ...selectedBlock,
                                      items: selectedBlock.items.map((row) =>
                                        row.id === it.id ? { ...row, role: nextRole } : row,
                                      ),
                                    });
                                  }}
                                />
                                <input
                                  className="h-10 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm"
                                  placeholder={copy(locale, "Rôle (EN), optionnel", "Role (EN), optional")}
                                  value={it.role?.en ?? ""}
                                  onChange={(e) => {
                                    const en = e.target.value;
                                    const fr = it.role?.fr ?? "";
                                    const nextRole =
                                      fr.trim() || en.trim() ? { fr: fr || en || " ", en: en || " " } : undefined;
                                    replaceBlockAt(selectedBlock.id, {
                                      ...selectedBlock,
                                      items: selectedBlock.items.map((row) =>
                                        row.id === it.id ? { ...row, role: nextRole } : row,
                                      ),
                                    });
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                        {selectedBlock.items.length < 8 ? (
                          <Button
                            variant="secondary"
                            type="button"
                            className="min-h-10 w-full rounded-xl text-sm"
                            onClick={() =>
                              replaceBlockAt(selectedBlock.id, {
                                ...selectedBlock,
                                items: [
                                  ...selectedBlock.items,
                                  {
                                    id: `t-${crypto.randomUUID().slice(0, 10)}`,
                                    quote: {
                                      fr: copy(locale, "Nouveau témoignage.", "New testimonial."),
                                      en: copy(locale, "Nouveau témoignage.", "New testimonial."),
                                    },
                                    author: { fr: "—", en: "—" },
                                  },
                                ],
                              })
                            }
                          >
                            {copy(locale, "Ajouter un témoignage", "Add testimonial")}
                          </Button>
                        ) : null}
                      </section>
                    ) : selectedBlock.type === "home.faq" ? (
                      <section className="space-y-6 border-t border-foreground/10 pt-10">
                        <div>
                          <h3 className="text-base font-semibold">{copy(locale, "FAQ", "FAQ")}</h3>
                          <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                            {copy(locale, "Jusqu’à 24 questions. Affichage repliable sur le site public.", "Up to 24 items. Shown as expandable answers on the public site.")}
                          </p>
                        </div>
                        <div className="space-y-4">
                          {selectedBlock.items.map((it, itemIdx) => (
                            <div
                              key={it.id}
                              className="space-y-3 rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-4 dark:bg-white/[0.02]"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-sm font-semibold">
                                  {copy(locale, "Question", "Question")} {itemIdx + 1}
                                </span>
                                {selectedBlock.items.length > 1 ? (
                                  <Button
                                    variant="ghost"
                                    type="button"
                                    className="h-9 text-xs text-red-700 hover:bg-red-500/10 hover:text-red-800 dark:text-red-300"
                                    onClick={() =>
                                      replaceBlockAt(selectedBlock.id, {
                                        ...selectedBlock,
                                        items: selectedBlock.items.filter((x) => x.id !== it.id),
                                      })
                                    }
                                  >
                                    {copy(locale, "Retirer", "Remove")}
                                  </Button>
                                ) : null}
                              </div>
                              <div className="grid gap-3 sm:grid-cols-2">
                                <input
                                  className="h-10 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm"
                                  value={it.question.fr}
                                  onChange={(e) =>
                                    replaceBlockAt(selectedBlock.id, {
                                      ...selectedBlock,
                                      items: selectedBlock.items.map((row) =>
                                        row.id === it.id
                                          ? { ...row, question: { ...row.question, fr: e.target.value } }
                                          : row,
                                      ),
                                    })
                                  }
                                />
                                <input
                                  className="h-10 w-full rounded-xl border border-foreground/15 bg-background px-3 text-sm"
                                  value={it.question.en}
                                  onChange={(e) =>
                                    replaceBlockAt(selectedBlock.id, {
                                      ...selectedBlock,
                                      items: selectedBlock.items.map((row) =>
                                        row.id === it.id
                                          ? { ...row, question: { ...row.question, en: e.target.value } }
                                          : row,
                                      ),
                                    })
                                  }
                                />
                              </div>
                              <div className="grid gap-3 sm:grid-cols-2">
                                <textarea
                                  rows={3}
                                  className="w-full rounded-xl border border-foreground/15 bg-background px-3 py-2 text-sm"
                                  value={it.answer.fr}
                                  onChange={(e) =>
                                    replaceBlockAt(selectedBlock.id, {
                                      ...selectedBlock,
                                      items: selectedBlock.items.map((row) =>
                                        row.id === it.id
                                          ? { ...row, answer: { ...row.answer, fr: e.target.value } }
                                          : row,
                                      ),
                                    })
                                  }
                                />
                                <textarea
                                  rows={3}
                                  className="w-full rounded-xl border border-foreground/15 bg-background px-3 py-2 text-sm"
                                  value={it.answer.en}
                                  onChange={(e) =>
                                    replaceBlockAt(selectedBlock.id, {
                                      ...selectedBlock,
                                      items: selectedBlock.items.map((row) =>
                                        row.id === it.id
                                          ? { ...row, answer: { ...row.answer, en: e.target.value } }
                                          : row,
                                      ),
                                    })
                                  }
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                        {selectedBlock.items.length < 24 ? (
                          <Button
                            variant="secondary"
                            type="button"
                            className="min-h-10 w-full rounded-xl text-sm"
                            onClick={() =>
                              replaceBlockAt(selectedBlock.id, {
                                ...selectedBlock,
                                items: [
                                  ...selectedBlock.items,
                                  {
                                    id: `faq-${crypto.randomUUID().slice(0, 10)}`,
                                    question: {
                                      fr: copy(locale, "Nouvelle question ?", "New question?"),
                                      en: copy(locale, "Nouvelle question ?", "New question?"),
                                    },
                                    answer: {
                                      fr: copy(locale, "Réponse à personnaliser.", "Answer to customize."),
                                      en: copy(locale, "Réponse à personnaliser.", "Answer to customize."),
                                    },
                                  },
                                ],
                              })
                            }
                          >
                            {copy(locale, "Ajouter une question", "Add question")}
                          </Button>
                        ) : null}
                      </section>
                    ) : selectedBlock.type === "global.footer" ? (
                      <section className="space-y-6 border-t border-foreground/10 pt-10">
                        <div>
                          <h3 className="text-base font-semibold">{copy(locale, "Ligne du pied de page", "Footer line")}</h3>
                          <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                            {copy(
                              locale,
                              "Texte court affiché sous les colonnes du pied de page.",
                              "Short line shown below the footer columns.",
                            )}
                          </p>
                        </div>
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <label className="text-sm font-medium" htmlFor="footer-line-fr">
                              {copy(locale, "Français", "French")}
                            </label>
                            <textarea
                              id="footer-line-fr"
                              rows={2}
                              className="w-full rounded-xl border border-foreground/15 bg-background px-4 py-3 text-sm leading-relaxed"
                              value={selectedBlock.bottomText.fr}
                              onChange={(e) =>
                                replaceBlockAt(selectedBlock.id, {
                                  ...selectedBlock,
                                  bottomText: { ...selectedBlock.bottomText, fr: e.target.value },
                                })
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-medium" htmlFor="footer-line-en">
                              {copy(locale, "English", "English")}
                            </label>
                            <textarea
                              id="footer-line-en"
                              rows={2}
                              className="w-full rounded-xl border border-foreground/15 bg-background px-4 py-3 text-sm leading-relaxed"
                              value={selectedBlock.bottomText.en}
                              onChange={(e) =>
                                replaceBlockAt(selectedBlock.id, {
                                  ...selectedBlock,
                                  bottomText: { ...selectedBlock.bottomText, en: e.target.value },
                                })
                              }
                            />
                          </div>
                        </div>
                      </section>
                    ) : null}
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-base font-semibold">{copy(locale, "Sections de la page d’accueil", "Homepage sections")}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                        {copy(
                          locale,
                          "Ajoutez ou supprimez des blocs, changez l’ordre, puis ouvrez « Textes & médias » pour éditer le contenu détaillé. L’aperçu se met à jour tout de suite.",
                          "Add or remove blocks, reorder them, then open “Copy & media” to edit detailed content. The preview updates immediately.",
                        )}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-semibold uppercase tracking-wide text-foreground/55">
                        {copy(locale, "Ajouter une section", "Add section")}
                      </div>
                      <p className="text-xs leading-snug text-foreground/55">
                        {copy(
                          locale,
                          "Les liens CTA utilisent un chemin par langue (ex. FR /reservation, EN /booking), sans le préfixe /fr ou /en.",
                          "CTA links use a path per locale (e.g. FR /reservation, EN /booking), without the /fr or /en prefix.",
                        )}
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {STRUCTURE_ADD_BLOCK_TYPES.map((opt) => (
                          <Button
                            key={opt.type}
                            variant="secondary"
                            type="button"
                            className="min-h-10 justify-center rounded-xl px-2 text-left text-xs leading-snug sm:text-[0.8rem]"
                            onClick={() => addBlockSection(opt.type)}
                          >
                            {copy(locale, opt.labelFr, opt.labelEn)}
                          </Button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-semibold uppercase tracking-wide text-foreground/55">
                        {copy(locale, "Sections actuelles", "Current sections")}
                      </div>
                      <ul className="space-y-2">
                        {blocks.map((b, i) => (
                          <li
                            key={b.id}
                            className={cn(
                              "rounded-xl border border-foreground/10 bg-foreground/[0.02] p-3 dark:bg-white/[0.02]",
                              selectedBlockId === b.id && "ring-1 ring-primary/35",
                            )}
                          >
                            <div className="space-y-2">
                              <div className="min-w-0">
                                <div className="truncate text-sm font-semibold text-foreground">{labelForBlock(locale, b)}</div>
                                <div className="mt-0.5 font-mono text-[0.65rem] text-foreground/50">{b.type}</div>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                <Button
                                  variant="ghost"
                                  type="button"
                                  className="h-8 min-h-8 px-2 text-xs"
                                  disabled={i <= 0}
                                  aria-label={copy(locale, "Monter", "Move up")}
                                  onClick={() => moveBlock(b.id, -1)}
                                >
                                  {copy(locale, "Monter", "Up")}
                                </Button>
                                <Button
                                  variant="ghost"
                                  type="button"
                                  className="h-8 min-h-8 px-2 text-xs"
                                  disabled={i >= blocks.length - 1}
                                  aria-label={copy(locale, "Descendre", "Move down")}
                                  onClick={() => moveBlock(b.id, 1)}
                                >
                                  {copy(locale, "Descendre", "Down")}
                                </Button>
                                <Button
                                  variant="secondary"
                                  type="button"
                                  className="h-8 min-h-8 flex-1 px-2 text-xs sm:flex-none"
                                  onClick={() => openBlockInContentEditor(b.id)}
                                >
                                  {copy(locale, "Modifier le contenu", "Edit content")}
                                </Button>
                                <Button
                                  variant="ghost"
                                  type="button"
                                  className="h-8 min-h-8 px-2 text-xs text-red-700 hover:bg-red-500/10 hover:text-red-800 dark:text-red-300 dark:hover:text-red-200"
                                  onClick={() => {
                                    const ok = window.confirm(
                                      copy(
                                        locale,
                                        "Supprimer cette section ? Cette action est réversible tant que vous n’avez pas publié.",
                                        "Remove this section? You can undo by not publishing, or by restoring a version.",
                                      ),
                                    );
                                    if (!ok) return;
                                    removeBlockSection(b.id);
                                  }}
                                >
                                  {copy(locale, "Supprimer", "Remove")}
                                </Button>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                      {blocks.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-foreground/15 px-4 py-4 text-sm text-foreground/65">
                          {copy(
                            locale,
                            "Aucune section : ajoutez au moins une bannière ou un autre bloc pour afficher la page.",
                            "No sections yet: add at least a banner or another block to render the page.",
                          )}
                        </p>
                      ) : null}
                    </div>
                  </div>
                )}
              </div>
            )}
            </div>
          </div>
        </aside>
      </div>

      <div
        className={cn(
          "pointer-events-none fixed bottom-3 left-3 z-[100] flex max-w-[calc(100vw-1.25rem)] flex-col-reverse gap-2",
          "sm:bottom-4 sm:left-4 sm:max-w-none",
          "pb-[max(0.5rem,env(safe-area-inset-bottom))]",
        )}
      >
        <button
          type="button"
          aria-expanded={builderDockOpen}
          aria-controls="site-builder-floating-dock"
          className={cn(
            "pointer-events-auto flex items-center gap-2 self-start rounded-full border border-foreground/15 bg-background/95 py-2 pl-3 pr-2.5",
            "text-xs font-semibold text-foreground shadow-[0_8px_30px_-6px_rgba(0,0,0,0.35)] backdrop-blur-md",
            "ring-1 ring-black/5 dark:ring-white/10",
            "hover:bg-background",
          )}
          onClick={() => setBuilderDockOpen((o) => !o)}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="shrink-0 text-foreground/70" aria-hidden>
            <path
              d="M12 15a3 3 0 100-6 3 3 0 000 6z"
              stroke="currentColor"
              strokeWidth="1.75"
            />
            <path
              d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
          </svg>
          <span className="max-w-[9rem] truncate sm:max-w-[11rem]">{pageTitle}</span>
          <span className="rounded-md bg-foreground/10 px-1.5 py-0.5 font-mono text-[0.65rem] font-medium text-foreground/80">
            {currentVersionLabel}
          </span>
          <span className="sr-only">
            {builderDockOpen
              ? copy(locale, "Replier les commandes du builder", "Collapse builder controls")
              : copy(locale, "Afficher les commandes du builder", "Expand builder controls")}
          </span>
          <span className="text-foreground/50" aria-hidden>
            {builderDockOpen ? "–" : "+"}
          </span>
        </button>

        {builderDockOpen ? (
          <div
            id="site-builder-floating-dock"
            role="region"
            aria-label={copy(locale, "Commandes du builder", "Builder controls")}
            className={cn(
              "pointer-events-auto max-h-[min(72dvh,26rem)] w-[min(calc(100vw-1.25rem),17.5rem)] overflow-y-auto overscroll-y-contain rounded-2xl sm:w-[17.5rem]",
              "border border-foreground/15 bg-background/95 p-3 shadow-[0_16px_50px_-12px_rgba(0,0,0,0.4)] backdrop-blur-md",
              "ring-1 ring-black/5 dark:ring-white/10",
            )}
          >
            <p className="text-[0.65rem] font-semibold leading-snug text-foreground sm:text-xs">{pageTitle}</p>
            <p className="mt-1.5 text-[0.6rem] leading-snug text-foreground/65 sm:text-[0.65rem]">{pageLead}</p>

            <div className="relative mt-3">
              <button
                ref={versionMenuButtonRef}
                type="button"
                aria-expanded={versionMenuOpen}
                aria-haspopup="listbox"
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-lg border border-foreground/15 bg-background px-2.5 py-2 text-left text-xs font-medium",
                  "text-foreground hover:bg-foreground/5",
                )}
                onClick={() => setVersionMenuOpen((o) => !o)}
              >
                <span className="min-w-0 truncate">
                  {copy(locale, "Versions", "Versions")}
                  <span className="ml-1.5 font-mono text-[0.7rem] text-foreground/70">{currentVersionLabel}</span>
                </span>
                <span className="shrink-0 text-foreground/50" aria-hidden>
                  {versionMenuOpen ? "\u25B2" : "\u25BC"}
                </span>
              </button>
            </div>

            {versionMenuOpen && versionMenuBox
              ? createPortal(
                  <ul
                    ref={versionMenuPopupRef}
                    className="fixed z-[220] overflow-y-auto overscroll-y-contain rounded-lg border border-foreground/15 bg-background py-1 shadow-xl"
                    role="listbox"
                    style={
                      {
                        top: versionMenuBox.top,
                        left: versionMenuBox.left,
                        width: versionMenuBox.width,
                        maxHeight: versionMenuBox.maxHeight,
                      } satisfies CSSProperties
                    }
                  >
                    {versions.length === 0 ? (
                      <li className="px-2.5 py-2 text-xs text-foreground/60">
                        {copy(locale, "Aucune version.", "No versions.")}
                      </li>
                    ) : (
                      versions.map((v) => {
                        const isCurrent = draftVersionId === v.id;
                        return (
                          <li key={v.id} role="option" aria-selected={isCurrent}>
                            <button
                              type="button"
                              disabled={isCurrent}
                              className={cn(
                                "flex w-full flex-col items-start gap-0.5 px-2.5 py-2 text-left text-xs",
                                "hover:bg-foreground/5 disabled:cursor-default disabled:opacity-50",
                                isCurrent && "bg-primary/8",
                              )}
                              onClick={() => {
                                if (isCurrent) return;
                                setVersionMenuOpen(false);
                                void rollbackTo(v.id, v.version);
                              }}
                            >
                              <span className="font-semibold">
                                v{v.version}
                                <span className="ml-1.5 font-normal text-foreground/65">({v.status})</span>
                                {isCurrent ? (
                                  <span className="ml-1.5 text-[0.65rem] text-primary">
                                    {copy(locale, "· brouillon", "· draft")}
                                  </span>
                                ) : null}
                              </span>
                              {v.note ? (
                                <span className="line-clamp-2 text-[0.65rem] text-foreground/60">{v.note}</span>
                              ) : null}
                              {!isCurrent ? (
                                <span className="text-[0.6rem] text-foreground/55">
                                  {copy(locale, "Restaurer et publier", "Restore & publish")}
                                </span>
                              ) : null}
                            </button>
                          </li>
                        );
                      })
                    )}
                  </ul>,
                  document.body,
                )
              : null}

            <div className="mt-2.5 flex flex-col gap-1.5">
              <Button
                className="min-h-9 w-full rounded-lg px-2 text-xs"
                type="button"
                onClick={() => void publishCurrentDraft()}
                disabled={publishing || !draftVersionId || !config}
              >
                {publishing
                  ? copy(locale, "Enregistrement et publication…", "Saving and publishing…")
                  : copy(locale, "Enregistrer et publier", "Save and publish")}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
