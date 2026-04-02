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
      setError(copy(locale, "Slug et langue déjà utilisés.", "Slug and language already in use."));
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

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="block text-sm font-medium text-foreground">
          slug
          <input value={slug} onChange={(e) => setSlug(e.target.value)} className={inp} />
        </label>
        <label className="block text-sm font-medium text-foreground">
          {copy(locale, "Langue", "Language")}
          <select
            value={pageLocale}
            onChange={(e) => setPageLocale(e.target.value)}
            className={inp}
          >
            <option value="fr">fr</option>
            <option value="en">en</option>
          </select>
        </label>
        <label className="block text-sm font-medium text-foreground md:col-span-2">
          {copy(locale, "Titre (interne & défaut SEO)", "Title (internal & default SEO)")}
          <input value={title} onChange={(e) => setTitle(e.target.value)} className={inp} />
        </label>
        <label className="block text-sm font-medium text-foreground md:col-span-2">
          {copy(locale, "Meta titre (optionnel)", "Meta title (optional)")}
          <input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} className={inp} />
        </label>
        <label className="block text-sm font-medium text-foreground md:col-span-2">
          {copy(locale, "Meta description (optionnel)", "Meta description (optional)")}
          <textarea value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} className={ta} rows={2} />
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-foreground md:col-span-2">
          <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
          {copy(locale, "Publiée", "Published")}
        </label>
      </div>

      <div className="space-y-6 rounded-2xl border border-foreground/10 p-4">
        <h2 className="text-sm font-semibold text-foreground">{copy(locale, "Blocs", "Blocks")}</h2>
        {blocks.map((block, index) => (
          <div key={index} className="space-y-3 rounded-xl bg-foreground/[0.03] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-foreground/60">{block.type}</span>
              <Button type="button" variant="secondary" size="sm" onClick={() => removeBlock(index)}>
                {copy(locale, "Retirer", "Remove")}
              </Button>
            </div>
            {block.type === "hero" ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <label className="text-sm font-medium text-foreground">
                  titleFr
                  <input
                    value={block.titleFr}
                    onChange={(e) => updateBlock(index, { ...block, titleFr: e.target.value })}
                    className={inp}
                  />
                </label>
                <label className="text-sm font-medium text-foreground">
                  titleEn
                  <input
                    value={block.titleEn}
                    onChange={(e) => updateBlock(index, { ...block, titleEn: e.target.value })}
                    className={inp}
                  />
                </label>
                <label className="text-sm font-medium text-foreground md:col-span-2">
                  subtitleFr
                  <textarea
                    value={block.subtitleFr ?? ""}
                    onChange={(e) => updateBlock(index, { ...block, subtitleFr: e.target.value })}
                    className={ta}
                    rows={2}
                  />
                </label>
                <label className="text-sm font-medium text-foreground md:col-span-2">
                  subtitleEn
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
                  textFr
                  <textarea
                    value={block.textFr}
                    onChange={(e) => updateBlock(index, { ...block, textFr: e.target.value })}
                    className={ta}
                    rows={4}
                  />
                </label>
                <label className="text-sm font-medium text-foreground">
                  textEn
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
                  level
                  <select
                    value={block.level}
                    onChange={(e) =>
                      updateBlock(index, { ...block, level: Number(e.target.value) as 2 | 3 })
                    }
                    className={inp}
                  >
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                  </select>
                </label>
                <label className="text-sm font-medium text-foreground md:col-span-2">
                  textFr
                  <input
                    value={block.textFr}
                    onChange={(e) => updateBlock(index, { ...block, textFr: e.target.value })}
                    className={inp}
                  />
                </label>
                <label className="text-sm font-medium text-foreground md:col-span-3">
                  textEn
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
                  labelFr
                  <input
                    value={block.labelFr}
                    onChange={(e) => updateBlock(index, { ...block, labelFr: e.target.value })}
                    className={inp}
                  />
                </label>
                <label className="text-sm font-medium text-foreground">
                  labelEn
                  <input
                    value={block.labelEn}
                    onChange={(e) => updateBlock(index, { ...block, labelEn: e.target.value })}
                    className={inp}
                  />
                </label>
                <label className="text-sm font-medium text-foreground md:col-span-2">
                  href
                  <input
                    value={block.href}
                    onChange={(e) => updateBlock(index, { ...block, href: e.target.value })}
                    className={inp}
                  />
                </label>
                <label className="text-sm font-medium text-foreground">
                  variant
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
                    <option value="primary">primary</option>
                    <option value="secondary">secondary</option>
                  </select>
                </label>
              </div>
            ) : null}
          </div>
        ))}

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => setBlocks((p) => [...p, emptyHero()])}>
            + Hero
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => setBlocks((p) => [...p, emptyHeading()])}>
            + Heading
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => setBlocks((p) => [...p, emptyParagraph()])}>
            + Paragraph
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => setBlocks((p) => [...p, emptyCta()])}>
            + CTA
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
        {copy(locale, "URL publique : ", "Public URL: ")}
        <code className="rounded bg-foreground/10 px-1 py-0.5">
          /{pageLocale}/cms/{slug || "…"}
        </code>
        {published
          ? copy(
              locale,
              " — Lien aussi dans le menu du site (haut de page).",
              " — Also linked in the site header menu.",
            )
          : null}
      </p>
    </div>
  );
}
