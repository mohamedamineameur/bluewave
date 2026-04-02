"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { AppLocale } from "@/i18n/routing";
import { Button } from "@/ui/components/Button";

function copy(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
}

export function CmsNewPageForm({ locale }: { locale: AppLocale }) {
  const router = useRouter();
  const [slug, setSlug] = useState("nouvelle-page");
  const [pageLocale, setPageLocale] = useState<"fr" | "en">("fr");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inp = "mt-1 h-11 w-full rounded-lg border border-foreground/15 bg-background px-3 text-sm";

  async function create() {
    setBusy(true);
    setError(null);
    const response = await fetch("/api/admin/cms/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        locale: pageLocale,
        title: title.trim() || slug,
        published: false,
        blocks: [],
      }),
    });
    setBusy(false);
    if (response.status === 409) {
      setError(copy(locale, "Ce slug existe déjà pour cette langue.", "This slug already exists for that language."));
      return;
    }
    if (!response.ok) {
      setError(copy(locale, "Création impossible (slug : minuscules et tirets).", "Could not create (slug: lowercase and hyphens)."));
      return;
    }
    const json = (await response.json()) as { id: string };
    router.push(`/${locale}/admin/content/pages/${json.id}`);
    router.refresh();
  }

  return (
    <div className="rounded-2xl border border-foreground/10 p-4 sm:p-5">
      <h2 className="text-sm font-semibold text-foreground">
        {copy(locale, "Nouvelle page", "New page")}
      </h2>
      {error ? (
        <p className="mt-3 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</p>
      ) : null}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="text-sm font-medium text-foreground">
          slug
          <input value={slug} onChange={(e) => setSlug(e.target.value)} className={inp} />
        </label>
        <label className="text-sm font-medium text-foreground">
          {copy(locale, "Langue", "Language")}
          <select
            value={pageLocale}
            onChange={(e) => setPageLocale(e.target.value as "fr" | "en")}
            className={inp}
          >
            <option value="fr">fr</option>
            <option value="en">en</option>
          </select>
        </label>
        <label className="text-sm font-medium text-foreground">
          {copy(locale, "Titre", "Title")}
          <input value={title} onChange={(e) => setTitle(e.target.value)} className={inp} placeholder={slug} />
        </label>
      </div>
      <Button type="button" className="mt-4 min-h-11" onClick={create} disabled={busy}>
        {busy ? copy(locale, "Création…", "Creating…") : copy(locale, "Créer", "Create")}
      </Button>
      <p className="mt-3 text-xs text-foreground/65">
        {copy(
          locale,
          "La page est créée en brouillon. Ouvrez-la, cochez « Publiée », enregistrez : le lien apparaît dans le menu du site.",
          "The page is created as a draft. Open it, check Published, save: the link appears in the site menu.",
        )}
      </p>
    </div>
  );
}
