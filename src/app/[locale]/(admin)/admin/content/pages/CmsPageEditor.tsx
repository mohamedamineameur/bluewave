"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { AppLocale } from "@/i18n/routing";
import type { CmsBlock } from "@/server/cms/cmsBlocks";
import { Button } from "@/ui/components/Button";

function copy(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
}

type PagePayload = {
  id: string;
  slug: string;
  locale: string;
  title: string;
  metaTitle: string | null;
  metaDescription: string | null;
  published: boolean;
  blocks: CmsBlock[];
};

const emptyHero = (): CmsBlock => ({
  type: "hero",
  titleFr: "",
  titleEn: "",
  subtitleFr: "",
  subtitleEn: "",
});

const emptyParagraph = (): CmsBlock => ({
  type: "paragraph",
  textFr: "",
  textEn: "",
});

const emptyHeading = (): CmsBlock => ({
  type: "heading",
  level: 2,
  textFr: "",
  textEn: "",
});

const emptyCta = (): CmsBlock => ({
  type: "cta",
  labelFr: "Action",
  labelEn: "Action",
  href: "/fr",
  variant: "primary",
});

function blockKindLabel(locale: AppLocale, type: CmsBlock["type"]): string {
  if (type === "hero") {
    return copy(locale, "Grand bandeau (titre + sous-titre)", "Large banner (title + subtitle)");
  }
  if (type === "heading") {
    return copy(locale, "Titre intermédiaire", "Section heading");
  }
  if (type === "paragraph") {
    return copy(locale, "Paragraphe de texte", "Text paragraph");
  }
  return copy(locale, "Bouton (lien)", "Button (link)");
}

export function CmsPageEditor({ locale, initial }: { locale: AppLocale; initial: PagePayload }) {
  const router = useRouter();
  const [slug, setSlug] = useState(initial.slug);
  const [pageLocale, setPageLocale] = useState(initial.locale);
  const [title, setTitle] = useState(initial.title);
  const [metaTitle, setMetaTitle] = useState(initial.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(initial.metaDescription ?? "");
  const [published, setPublished] = useState(initial.published);
  const [blocks, setBlocks] = useState<CmsBlock[]>(initial.blocks);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const inp = "mt-1 h-11 w-full rounded-lg border border-foreground/15 bg-background px-3 text-sm";
  const ta = `${inp} h-auto min-h-[4rem] py-2`;

  async function save() {
    setSaving(true);
    setError(null);
    const response = await fetch(`/api/admin/cms/pages/${initial.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        locale: pageLocale,
        title,
        metaTitle: metaTitle.trim() || null,
        metaDescription: metaDescription.trim() || null,
        published,
        blocks,
      }),
    });
    setSaving(false);
    if (response.status === 409) {
      setError(
        copy(
          locale,
          "Cette langue et cette fin d’adresse web sont déjà utilisées. Changez l’un ou l’autre.",
          "This language and web address ending are already in use. Change one of them.",
        ),
      );
      return;
    }
    if (!response.ok) {
      setError(copy(locale, "Enregistrement impossible.", "Unable to save."));
      return;
    }
    router.refresh();
  }

  async function remove() {
    if (!window.confirm(copy(locale, "Supprimer cette page ?", "Delete this page?"))) return;
    setDeleting(true);
    setError(null);
    const response = await fetch(`/api/admin/cms/pages/${initial.id}`, { method: "DELETE" });
    setDeleting(false);
    if (!response.ok) {
      setError(copy(locale, "Suppression impossible.", "Unable to delete."));
      return;
    }
    router.push(`/${locale}/admin/content/pages`);
    router.refresh();
  }

  function updateBlock(index: number, next: CmsBlock) {
    setBlocks((prev) => prev.map((b, i) => (i === index ? next : b)));
  }

  function removeBlock(index: number) {
    setBlocks((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <div className="mt-8 space-y-8">
      {error ? (
        <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</p>
      ) : null}

      <div className="rounded-2xl border border-foreground/10 p-4 sm:p-5">
        <h2 className="text-base font-semibold text-foreground">
          {copy(locale, "Réglages de la page", "Page settings")}
        </h2>
        <p className="mt-1 text-sm text-foreground/70">
          {copy(
            locale,
            "Ces informations définissent l’adresse de la page et comment elle apparaît dans les moteurs de recherche (optionnel).",
            "These control the page address and how it may appear in search results (optional).",
          )}
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="block text-sm font-medium text-foreground">
            {copy(locale, "Fin de l’adresse web", "End of the web address")}
            <input value={slug} onChange={(e) => setSlug(e.target.value)} className={inp} />
            <span className="mt-1 block font-mono text-xs text-foreground/60">
              /{pageLocale}/cms/{slug || "…"}
            </span>
          </label>
          <label className="block text-sm font-medium text-foreground">
            {copy(locale, "Langue de la page", "Page language")}
            <select value={pageLocale} onChange={(e) => setPageLocale(e.target.value)} className={inp}>
              <option value="fr">{copy(locale, "Français", "French")}</option>
              <option value="en">{copy(locale, "Anglais", "English")}</option>
            </select>
          </label>
          <label className="block text-sm font-medium text-foreground md:col-span-2">
            {copy(locale, "Titre principal (interne et affichage par défaut)", "Main title (internal and default display)")}
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={inp} />
          </label>
          <label className="block text-sm font-medium text-foreground md:col-span-2">
            {copy(locale, "Titre pour Google et autres moteurs (optionnel)", "Title for Google and search (optional)")}
            <input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} className={inp} />
          </label>
          <label className="block text-sm font-medium text-foreground md:col-span-2">
            {copy(
              locale,
              "Courte description pour Google (optionnel, 1–2 phrases)",
              "Short description for Google (optional, 1–2 sentences)",
            )}
            <textarea value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} className={ta} rows={2} />
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-foreground md:col-span-2">
            <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
            {copy(
              locale,
              "Page publiée (visible sur le site et dans le menu du haut)",
              "Published (visible on the site and in the top menu)",
            )}
          </label>
        </div>
      </div>

      <div className="space-y-6 rounded-2xl border border-foreground/10 p-4 sm:p-5">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            {copy(locale, "Contenu de la page", "Page content")}
          </h2>
          <p className="mt-1 text-sm text-foreground/70">
            {copy(
              locale,
              "Ajoutez des blocs et faites-les défiler du haut vers le bas : c’est l’ordre d’affichage sur le site.",
              "Add blocks from top to bottom: that is the order visitors see.",
            )}
          </p>
        </div>
        {blocks.map((block, index) => (
          <div key={index} className="space-y-3 rounded-xl bg-foreground/[0.03] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-foreground">{blockKindLabel(locale, block.type)}</span>
              <Button type="button" variant="secondary" size="sm" onClick={() => removeBlock(index)}>
                {copy(locale, "Retirer ce bloc", "Remove this block")}
              </Button>
            </div>
            {block.type === "hero" ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <label className="text-sm font-medium text-foreground">
                  {copy(locale, "Titre (français)", "Title (French)")}
                  <input
                    value={block.titleFr}
                    onChange={(e) => updateBlock(index, { ...block, titleFr: e.target.value })}
                    className={inp}
                  />
                </label>
                <label className="text-sm font-medium text-foreground">
                  {copy(locale, "Titre (anglais)", "Title (English)")}
                  <input
                    value={block.titleEn}
                    onChange={(e) => updateBlock(index, { ...block, titleEn: e.target.value })}
                    className={inp}
                  />
                </label>
                <label className="text-sm font-medium text-foreground md:col-span-2">
                  {copy(locale, "Sous-titre (français)", "Subtitle (French)")}
                  <textarea
                    value={block.subtitleFr ?? ""}
                    onChange={(e) => updateBlock(index, { ...block, subtitleFr: e.target.value })}
                    className={ta}
                    rows={2}
                  />
                </label>
                <label className="text-sm font-medium text-foreground md:col-span-2">
                  {copy(locale, "Sous-titre (anglais)", "Subtitle (English)")}
                  <textarea
                    value={block.subtitleEn ?? ""}
                    onChange={(e) => updateBlock(index, { ...block, subtitleEn: e.target.value })}
                    className={ta}
                    rows={2}
                  />
                </label>
              </div>
            ) : null}
            {block.type === "paragraph" ? (
              <div className="grid grid-cols-1 gap-3">
                <label className="text-sm font-medium text-foreground">
                  {copy(locale, "Texte (français)", "Text (French)")}
                  <textarea
                    value={block.textFr}
                    onChange={(e) => updateBlock(index, { ...block, textFr: e.target.value })}
                    className={ta}
                    rows={4}
                  />
                </label>
                <label className="text-sm font-medium text-foreground">
                  {copy(locale, "Text (English)", "Text (English)")}
                  <textarea
                    value={block.textEn}
                    onChange={(e) => updateBlock(index, { ...block, textEn: e.target.value })}
                    className={ta}
                    rows={4}
                  />
                </label>
              </div>
            ) : null}
            {block.type === "heading" ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <label className="text-sm font-medium text-foreground">
                  {copy(locale, "Taille du titre", "Heading size")}
                  <select
                    value={block.level}
                    onChange={(e) =>
                      updateBlock(index, { ...block, level: Number(e.target.value) as 2 | 3 })
                    }
                    className={inp}
                  >
                    <option value={2}>{copy(locale, "Moyen (recommandé)", "Medium (recommended)")}</option>
                    <option value={3}>{copy(locale, "Plus petit", "Smaller")}</option>
                  </select>
                </label>
                <label className="text-sm font-medium text-foreground md:col-span-2">
                  {copy(locale, "Texte (français)", "Text (French)")}
                  <input
                    value={block.textFr}
                    onChange={(e) => updateBlock(index, { ...block, textFr: e.target.value })}
                    className={inp}
                  />
                </label>
                <label className="text-sm font-medium text-foreground md:col-span-3">
                  {copy(locale, "Texte (anglais)", "Text (English)")}
                  <input
                    value={block.textEn}
                    onChange={(e) => updateBlock(index, { ...block, textEn: e.target.value })}
                    className={inp}
                  />
                </label>
              </div>
            ) : null}
            {block.type === "cta" ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <label className="text-sm font-medium text-foreground">
                  {copy(locale, "Libellé du bouton (français)", "Button label (French)")}
                  <input
                    value={block.labelFr}
                    onChange={(e) => updateBlock(index, { ...block, labelFr: e.target.value })}
                    className={inp}
                  />
                </label>
                <label className="text-sm font-medium text-foreground">
                  {copy(locale, "Libellé du bouton (anglais)", "Button label (English)")}
                  <input
                    value={block.labelEn}
                    onChange={(e) => updateBlock(index, { ...block, labelEn: e.target.value })}
                    className={inp}
                  />
                </label>
                <label className="text-sm font-medium text-foreground md:col-span-2">
                  {copy(locale, "Lien du bouton (page du site ou adresse complète)", "Button link (site page or full URL)")}
                  <input
                    value={block.href}
                    onChange={(e) => updateBlock(index, { ...block, href: e.target.value })}
                    className={inp}
                    placeholder="/fr/soumission"
                  />
                </label>
                <label className="text-sm font-medium text-foreground">
                  {copy(locale, "Style du bouton", "Button style")}
                  <select
                    value={block.variant ?? "primary"}
                    onChange={(e) =>
                      updateBlock(index, {
                        ...block,
                        variant: e.target.value as "primary" | "secondary",
                      })
                    }
                    className={inp}
                  >
                    <option value="primary">{copy(locale, "Principal (mis en avant)", "Primary (emphasized)")}</option>
                    <option value="secondary">{copy(locale, "Secondaire (discret)", "Secondary (subtle)")}</option>
                  </select>
                </label>
              </div>
            ) : null}
          </div>
        ))}

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => setBlocks((p) => [...p, emptyHero()])}>
            {copy(locale, "+ Grand bandeau", "+ Banner")}
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => setBlocks((p) => [...p, emptyHeading()])}>
            {copy(locale, "+ Titre", "+ Heading")}
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => setBlocks((p) => [...p, emptyParagraph()])}>
            {copy(locale, "+ Paragraphe", "+ Paragraph")}
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => setBlocks((p) => [...p, emptyCta()])}>
            {copy(locale, "+ Bouton", "+ Button")}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="button" className="min-h-11" onClick={save} disabled={saving}>
          {saving ? copy(locale, "Enregistrement…", "Saving…") : copy(locale, "Enregistrer", "Save")}
        </Button>
        <Button type="button" variant="secondary" className="min-h-11" onClick={remove} disabled={deleting}>
          {copy(locale, "Supprimer la page", "Delete page")}
        </Button>
      </div>

      <p className="text-xs text-foreground/65">
        {copy(locale, "Adresse publique : ", "Public address: ")}
        <code className="rounded bg-foreground/10 px-1 py-0.5">
          /{pageLocale}/cms/{slug || "…"}
        </code>
        {published
          ? copy(
              locale,
              " — Visible dans le menu du haut du site.",
              " — Shown in the site’s top menu.",
            )
          : copy(locale, " — Brouillon : les visiteurs ne voient pas cette page.", " — Draft: visitors do not see this page.")}
      </p>
    </div>
  );
}
