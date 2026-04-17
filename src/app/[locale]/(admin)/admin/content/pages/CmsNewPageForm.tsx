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
  const [linkPath, setLinkPath] = useState("nouvelle-page");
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
        slug: linkPath,
        locale: pageLocale,
        title: title.trim() || linkPath,
        published: false,
        blocks: [],
      }),
    });
    setBusy(false);
    if (response.status === 409) {
      setError(
        copy(
          locale,
          "Une page avec ce lien existe déjà pour cette langue. Changez l’adresse dans le lien ou la langue.",
          "A page with this web address already exists for that language. Change the link text or the language.",
        ),
      );
      return;
    }
    if (!response.ok) {
      setError(
        copy(
          locale,
          "Impossible de créer la page. Utilisez uniquement des lettres minuscules, des chiffres et des tirets (ex. a-propos).",
          "Could not create the page. Use only lowercase letters, numbers, and hyphens (e.g. about-us).",
        ),
      );
      return;
    }
    const json = (await response.json()) as { id: string };
    router.push(`/${locale}/admin/content/pages/${json.id}`);
    router.refresh();
  }

  return (
    <div className="rounded-2xl border border-foreground/10 p-4 sm:p-5">
      <h2 className="text-base font-semibold text-foreground">
        {copy(locale, "Créer une nouvelle page", "Create a new page")}
      </h2>
      {error ? (
        <p className="mt-3 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</p>
      ) : null}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="text-sm font-medium text-foreground">
          {copy(locale, "Titre de la page", "Page title")}
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inp}
            placeholder={copy(locale, "ex. À propos", "e.g. About us")}
          />
        </label>
        <label className="text-sm font-medium text-foreground">
          {copy(locale, "Langue de cette page", "Page language")}
          <select
            value={pageLocale}
            onChange={(e) => setPageLocale(e.target.value as "fr" | "en")}
            className={inp}
          >
            <option value="fr">{copy(locale, "Français", "French")}</option>
            <option value="en">{copy(locale, "Anglais", "English")}</option>
          </select>
        </label>
        <label className="text-sm font-medium text-foreground">
          {copy(locale, "Fin de l’adresse web", "End of the web address")}
          <input value={linkPath} onChange={(e) => setLinkPath(e.target.value)} className={inp} />
          <span className="mt-1 block font-mono text-xs text-foreground/60">
            …/{pageLocale}/cms/
            {linkPath || "…"}
          </span>
        </label>
      </div>
      <p className="mt-3 text-xs text-foreground/65">
        {copy(
          locale,
          "La fin de l’adresse : uniquement minuscules et tirets, sans espaces (ex. politique-de-confidentialite). Vous pourrez la modifier plus tard.",
          "The end of the URL: lowercase and hyphens only, no spaces (e.g. privacy-policy). You can change it later.",
        )}
      </p>
      <Button type="button" className="mt-4 min-h-11" onClick={create} disabled={busy}>
        {busy ? copy(locale, "Création…", "Creating…") : copy(locale, "Créer la page", "Create page")}
      </Button>
      <p className="mt-3 text-xs text-foreground/65">
        {copy(
          locale,
          "La page est créée en brouillon. Ensuite, ouvrez-la pour ajouter le contenu, puis cochez « Publiée » et enregistrez.",
          "The page is created as a draft. Then open it to add content, check Published, and save.",
        )}
      </p>
    </div>
  );
}
