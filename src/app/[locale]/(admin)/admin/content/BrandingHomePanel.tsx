"use client";

import { useLocale } from "next-intl";
import { useEffect, useState } from "react";

import type { AppLocale } from "@/i18n/routing";
import { cn } from "@/ui/cn";
import { Button } from "@/ui/components/Button";

function copy(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
}

export function BrandingHomePanel({ embedded }: { embedded?: boolean } = {}) {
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
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const inp = "mt-1 h-11 w-full rounded-lg border border-foreground/15 bg-background px-3 text-sm";
  const hint = "mt-1 text-xs text-foreground/65";

  async function uploadHeroImage(file: File): Promise<{ ok: true; publicUrl: string } | { ok: false; error: string }> {
    const contentType = file.type;
    if (!["image/png", "image/jpeg", "image/webp"].includes(contentType)) {
      return { ok: false, error: copy(locale, "Format non supporté (PNG/JPG/WebP).", "Unsupported format (PNG/JPG/WebP).") };
    }
    if (file.size > 6 * 1024 * 1024) {
      return { ok: false, error: copy(locale, "Fichier trop lourd (max 6 Mo).", "File too large (max 6 MB).") };
    }

    const fd = new FormData();
    fd.append("purpose", "home_hero");
    fd.append("file", file);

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
      <p className={cn("text-sm text-foreground/70", embedded ? "pt-2" : "mt-6")}>
        {copy(locale, "Chargement…", "Loading…")}
      </p>
    );
  }

  return (
    <div
      className={cn(
        "space-y-6",
        embedded ? "pt-2" : "mt-8 rounded-2xl border border-foreground/10 p-4 sm:p-5",
      )}
    >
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
      {uploadError ? (
        <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">{uploadError}</p>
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
          <div className="md:col-span-2">
            <div className="text-sm font-medium text-foreground">
              {copy(locale, "Uploader une image (Azure)", "Upload an image (Azure)")}
            </div>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="block w-full text-sm"
                disabled={uploadBusy}
                onChange={(e) => {
                  const inputEl = e.currentTarget;
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setUploadError(null);
                  setUploadBusy(true);
                  uploadHeroImage(file)
                    .then((out) => {
                      if (!out.ok) {
                        setUploadError(out.error);
                        return;
                      }
                      setHomeHeroImagePath(out.publicUrl);
                    })
                    .catch(() => setUploadError(copy(locale, "Erreur réseau.", "Network error.")))
                    .finally(() => {
                      setUploadBusy(false);
                      inputEl.value = "";
                    });
                }}
              />
              <div className="text-xs text-foreground/60">
                {uploadBusy
                  ? copy(locale, "Upload en cours…", "Uploading…")
                  : copy(locale, "PNG/JPG/WebP, 6 Mo max.", "PNG/JPG/WebP, max 6MB.")}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Button type="button" className="min-h-11" onClick={save} disabled={saving}>
        {saving ? copy(locale, "Enregistrement…", "Saving…") : copy(locale, "Enregistrer apparence et accueil", "Save appearance and home")}
      </Button>
    </div>
  );
}
