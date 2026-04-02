"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";

import type { AppLocale } from "@/i18n/routing";
import { cn } from "@/ui/cn";
import { Button } from "@/ui/components/Button";

function copy(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
}

export function BrandingHomePanel() {
  const locale = useLocale() as AppLocale;
  const [themePrimary, setThemePrimary] = useState("");
  const [themeBackground, setThemeBackground] = useState("");
  const [themeSurface, setThemeSurface] = useState("");
  const [themeForeground, setThemeForeground] = useState("");
  const [homeHeroTitleFr, setHomeHeroTitleFr] = useState("");
  const [homeHeroTitleEn, setHomeHeroTitleEn] = useState("");
  const [homeHeroSubtitleFr, setHomeHeroSubtitleFr] = useState("");
  const [homeHeroSubtitleEn, setHomeHeroSubtitleEn] = useState("");
  const [homeHeroImagePath, setHomeHeroImagePath] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const inp = "mt-1 h-11 w-full rounded-lg border border-foreground/15 bg-background px-3 text-sm";
  const hint = "mt-1 text-xs text-foreground/65";

  useEffect(() => {
    setLoading(true);
    fetch("/api/admin/content/branding")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((json: Record<string, string>) => {
        setThemePrimary(json.themePrimary ?? "");
        setThemeBackground(json.themeBackground ?? "");
        setThemeSurface(json.themeSurface ?? "");
        setThemeForeground(json.themeForeground ?? "");
        setHomeHeroTitleFr(json.homeHeroTitleFr ?? "");
        setHomeHeroTitleEn(json.homeHeroTitleEn ?? "");
        setHomeHeroSubtitleFr(json.homeHeroSubtitleFr ?? "");
        setHomeHeroSubtitleEn(json.homeHeroSubtitleEn ?? "");
        setHomeHeroImagePath(json.homeHeroImagePath ?? "");
      })
      .catch(() =>
        setError(copy(locale, "Impossible de charger l’apparence.", "Unable to load appearance settings.")),
      )
      .finally(() => setLoading(false));
  }, [locale]);

  async function save() {
    setSaving(true);
    setError(null);
    const response = await fetch("/api/admin/content/branding", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        themePrimary,
        themeBackground,
        themeSurface,
        themeForeground,
        homeHeroTitleFr,
        homeHeroTitleEn,
        homeHeroSubtitleFr,
        homeHeroSubtitleEn,
        homeHeroImagePath,
      }),
    });
    setSaving(false);
    if (!response.ok) {
      if (response.status === 400) {
        const body = await response.json().catch(() => ({}));
        if ((body as { error?: string }).error === "invalid_image_path") {
          setError(
            copy(
              locale,
              "Chemin d’image invalide (ex. /hero.png, sans ..).",
              "Invalid image path (e.g. /hero.png, no ..).",
            ),
          );
          return;
        }
      }
      setError(copy(locale, "Enregistrement impossible.", "Unable to save."));
    }
  }

  if (loading) {
    return (
      <p className="mt-6 text-sm text-foreground/70">
        {copy(locale, "Chargement…", "Loading…")}
      </p>
    );
  }

  return (
    <div className="mt-8 space-y-6 rounded-2xl border border-foreground/10 p-4 sm:p-5">
      <div>
        <h2 className="text-sm font-semibold text-foreground">
          {copy(locale, "Couleurs du site (public)", "Public site colors")}
        </h2>
        <p className="mt-1 text-sm text-foreground/75">
          {copy(
            locale,
            "Laisser vide pour garder les couleurs par défaut. Format hexadécimal : #0a2a66",
            "Leave empty for defaults. Hex format: #0a2a66",
          )}
        </p>
      </div>

      {error ? (
        <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-foreground">
          {copy(locale, "Couleur primaire", "Primary")}
          <input value={themePrimary} onChange={(e) => setThemePrimary(e.target.value)} className={inp} placeholder="#0a2a66" />
        </label>
        <label className="block text-sm font-medium text-foreground">
          {copy(locale, "Arrière-plan", "Background")}
          <input value={themeBackground} onChange={(e) => setThemeBackground(e.target.value)} className={inp} placeholder="#ffffff" />
        </label>
        <label className="block text-sm font-medium text-foreground">
          {copy(locale, "Surface (cartes)", "Surface (cards)")}
          <input value={themeSurface} onChange={(e) => setThemeSurface(e.target.value)} className={inp} placeholder="#f5f7ff" />
        </label>
        <label className="block text-sm font-medium text-foreground">
          {copy(locale, "Texte principal", "Foreground")}
          <input value={themeForeground} onChange={(e) => setThemeForeground(e.target.value)} className={inp} placeholder="#0b1220" />
        </label>
      </div>

      <div className="border-t border-foreground/10 pt-6">
        <h2 className="text-sm font-semibold text-foreground">
          {copy(locale, "Accueil : surtitres du hero", "Home: hero headings")}
        </h2>
        <p className={hint}>
          {copy(
            locale,
            "Vide = texte des fichiers de traduction (messages). Remplir pour forcer l’affichage.",
            "Empty = translation files. Fill to override.",
          )}
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="block text-sm font-medium text-foreground">
            {copy(locale, "Titre hero (FR)", "Hero title (FR)")}
            <input value={homeHeroTitleFr} onChange={(e) => setHomeHeroTitleFr(e.target.value)} className={inp} />
          </label>
          <label className="block text-sm font-medium text-foreground">
            {copy(locale, "Titre hero (EN)", "Hero title (EN)")}
            <input value={homeHeroTitleEn} onChange={(e) => setHomeHeroTitleEn(e.target.value)} className={inp} />
          </label>
          <label className="block text-sm font-medium text-foreground md:col-span-2">
            {copy(locale, "Sous-titre hero (FR)", "Hero subtitle (FR)")}
            <textarea
              value={homeHeroSubtitleFr}
              onChange={(e) => setHomeHeroSubtitleFr(e.target.value)}
              rows={3}
              className={`${inp} h-auto min-h-[5rem] py-2`}
            />
          </label>
          <label className="block text-sm font-medium text-foreground md:col-span-2">
            {copy(locale, "Sous-titre hero (EN)", "Hero subtitle (EN)")}
            <textarea
              value={homeHeroSubtitleEn}
              onChange={(e) => setHomeHeroSubtitleEn(e.target.value)}
              rows={3}
              className={`${inp} h-auto min-h-[5rem] py-2`}
            />
          </label>
          <label className="block text-sm font-medium text-foreground md:col-span-2">
            {copy(locale, "Image hero (chemin public)", "Hero image (public path)")}
            <input
              value={homeHeroImagePath}
              onChange={(e) => setHomeHeroImagePath(e.target.value)}
              className={inp}
              placeholder="/hero-worker-v2.png"
            />
          </label>
        </div>
      </div>

      <Button type="button" className="min-h-11" onClick={save} disabled={saving}>
        {saving ? copy(locale, "Enregistrement…", "Saving…") : copy(locale, "Enregistrer apparence et accueil", "Save appearance and home")}
      </Button>
    </div>
  );
}

export function CmsPagesPromo() {
  const locale = useLocale() as AppLocale;
  return (
    <div className="mt-8 rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-4 sm:p-5">
      <h2 className="text-sm font-semibold text-foreground">
        {copy(locale, "Pages CMS", "CMS pages")}
      </h2>
      <p className="mt-2 text-sm text-foreground/80">
        {copy(
          locale,
          "Créez des pages marketing supplémentaires (blocs hero, texte, boutons) publiées sous /cms/…",
          "Create additional marketing pages (hero, text, CTA blocks) published under /cms/…",
        )}
      </p>
      <Link
        href={`/${locale}/admin/content/pages`}
        className={cn(
          "mt-4 inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-medium",
          "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90",
          "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/35",
        )}
      >
        {copy(locale, "Gérer les pages", "Manage pages")}
      </Link>
    </div>
  );
}
