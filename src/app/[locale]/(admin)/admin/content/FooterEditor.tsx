"use client";

import { useLocale } from "next-intl";
import { useCallback, useEffect, useState } from "react";

import type { AppLocale } from "@/i18n/routing";
import { Button } from "@/ui/components/Button";

function copy(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
}

type FooterColumnRow = {
  id: string;
  slug: string;
  titleFr: string;
  titleEn: string;
  position: number;
  isActive: boolean;
};

type FooterLinkRow = {
  id: string;
  footerColumnId: string;
  labelFr: string;
  labelEn: string;
  href: string;
  position: number;
  isExternal: boolean;
  isActive: boolean;
};

type ColumnDraft = {
  serverId: string | null;
  slug: string;
  titleFr: string;
  titleEn: string;
  isActive: boolean;
};

type LinkDraft = {
  serverId: string | null;
  columnRef: string;
  labelFr: string;
  labelEn: string;
  href: string;
  isExternal: boolean;
  isActive: boolean;
};

function slugify(raw: string): string {
  const s = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return s.length >= 2 ? s.slice(0, 64) : `col-${crypto.randomUUID().slice(0, 8)}`;
}

export function FooterEditor() {
  const locale = useLocale() as AppLocale;
  const [columns, setColumns] = useState<ColumnDraft[]>([]);
  const [links, setLinks] = useState<LinkDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const inp = "mt-1 h-11 w-full rounded-lg border border-foreground/15 bg-background px-3 text-sm";

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetch("/api/admin/content/footer")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((json: { columns: FooterColumnRow[]; links: FooterLinkRow[] }) => {
        const cols = [...json.columns].sort((a, b) => a.position - b.position);
        const ln = [...json.links].sort((a, b) => a.position - b.position);
        setColumns(
          cols.map((c) => ({
            serverId: c.id,
            slug: c.slug,
            titleFr: c.titleFr,
            titleEn: c.titleEn,
            isActive: c.isActive,
          })),
        );
        setLinks(
          ln.map((l) => ({
            serverId: l.id,
            columnRef: l.footerColumnId,
            labelFr: l.labelFr,
            labelEn: l.labelEn,
            href: l.href,
            isExternal: l.isExternal,
            isActive: l.isActive,
          })),
        );
      })
      .catch(() =>
        setError(copy(locale, "Impossible de charger le pied de page.", "Unable to load footer.")),
      )
      .finally(() => setLoading(false));
  }, [locale]);

  useEffect(() => {
    load();
  }, [load]);

  function columnRef(c: ColumnDraft): string {
    return c.serverId ?? c.slug;
  }

  async function save() {
    setSaving(true);
    setError(null);
    const slugSet = new Set(columns.map((c) => c.slug));
    if (slugSet.size !== columns.length) {
      setError(copy(locale, "Chaque colonne doit avoir un identifiant unique (slug).", "Each column needs a unique slug."));
      setSaving(false);
      return;
    }
    for (const c of columns) {
      if (c.slug.length < 2 || c.slug.length > 64) {
        setError(copy(locale, "Slug de colonne invalide (2–64 caractères).", "Invalid column slug (2–64 characters)."));
        setSaving(false);
        return;
      }
    }
    let position = 0;
    const linksOrderedPayload: Array<{
      id: null;
      footerColumnId: string;
      labelFr: string;
      labelEn: string;
      href: string;
      position: number;
      isExternal: boolean;
      isActive: boolean;
    }> = [];
    for (const c of columns) {
      const ref = c.serverId ?? c.slug;
      const forCol = links.filter((l) => l.columnRef === ref);
      for (const l of forCol) {
        linksOrderedPayload.push({
          id: null,
          footerColumnId: l.columnRef,
          labelFr: l.labelFr,
          labelEn: l.labelEn,
          href: l.href,
          position: position++,
          isExternal: l.isExternal,
          isActive: l.isActive,
        });
      }
    }

    const payload = {
      columns: columns.map((c, i) => ({
        id: c.serverId,
        slug: c.slug,
        titleFr: c.titleFr,
        titleEn: c.titleEn,
        position: i,
        isActive: c.isActive,
      })),
      links: linksOrderedPayload,
    };
    const response = await fetch("/api/admin/content/footer", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (!response.ok) {
      setError(copy(locale, "Enregistrement du pied de page impossible.", "Unable to save footer."));
      return;
    }
    load();
  }

  function addColumn() {
    const base = copy(locale, "nouvelle-colonne", "new-column");
    setColumns((prev) => [
      ...prev,
      {
        serverId: null,
        slug: slugify(`${base}-${prev.length + 1}`),
        titleFr: copy(locale, "Nouvelle colonne", "New column"),
        titleEn: "New column",
        isActive: true,
      },
    ]);
  }

  function addLink(column: ColumnDraft) {
    const ref = columnRef(column);
    setLinks((prev) => [
      ...prev,
      {
        serverId: null,
        columnRef: ref,
        labelFr: "Lien",
        labelEn: "Link",
        href: "/fr",
        isExternal: false,
        isActive: true,
      },
    ]);
  }

  if (loading) {
    return (
      <p className="mt-6 text-sm text-foreground/70">
        {copy(locale, "Chargement du pied de page…", "Loading footer…")}
      </p>
    );
  }

  return (
    <div className="mt-8 space-y-6 rounded-2xl border border-foreground/10 p-4 sm:p-5">
      <div>
        <h2 className="text-sm font-semibold text-foreground">
          {copy(locale, "Colonnes et liens (pied de page)", "Footer columns and links")}
        </h2>
        <p className="mt-1 text-sm text-foreground/75">
          {copy(
            locale,
            "Identifiant court (slug) : utilisé en interne pour rattacher les liens. Ne le changez pas sans ajuster les liens associés.",
            "Short slug: used internally to attach links. Changing it may require fixing related links.",
          )}
        </p>
      </div>

      {error ? (
        <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</p>
      ) : null}

      <div className="space-y-8">
        {columns.map((col, colIndex) => (
          <div key={`${col.slug}-${colIndex}`} className="rounded-xl border border-foreground/10 p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="block text-sm font-medium text-foreground">
                {copy(locale, "Slug (identifiant)", "Slug (id)")}
                <input
                  value={col.slug}
                  onChange={(e) => {
                    const next = e.target.value;
                    setColumns((prev) => {
                      const old = prev[colIndex]!;
                      if (!old.serverId) {
                        const oldRef = old.slug;
                        setLinks((lp) =>
                          lp.map((l) => (l.columnRef === oldRef ? { ...l, columnRef: next } : l)),
                        );
                      }
                      return prev.map((c, i) => (i === colIndex ? { ...c, slug: next } : c));
                    });
                  }}
                  className={inp}
                />
              </label>
              <label className="block text-sm font-medium text-foreground">
                {copy(locale, "Titre (FR)", "Title (FR)")}
                <input
                  value={col.titleFr}
                  onChange={(e) =>
                    setColumns((prev) =>
                      prev.map((c, i) => (i === colIndex ? { ...c, titleFr: e.target.value } : c)),
                    )
                  }
                  className={inp}
                />
              </label>
              <label className="block text-sm font-medium text-foreground">
                {copy(locale, "Titre (EN)", "Title (EN)")}
                <input
                  value={col.titleEn}
                  onChange={(e) =>
                    setColumns((prev) =>
                      prev.map((c, i) => (i === colIndex ? { ...c, titleEn: e.target.value } : c)),
                    )
                  }
                  className={inp}
                />
              </label>
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm font-medium text-foreground">
              <input
                type="checkbox"
                checked={col.isActive}
                onChange={(e) =>
                  setColumns((prev) =>
                    prev.map((c, i) => (i === colIndex ? { ...c, isActive: e.target.checked } : c)),
                  )
                }
              />
              {copy(locale, "Colonne active", "Column active")}
            </label>

            <div className="mt-4 space-y-3 border-t border-foreground/10 pt-4">
              <p className="text-xs font-medium uppercase tracking-wide text-foreground/60">
                {copy(locale, "Liens", "Links")}
              </p>
              {links
                .filter((l) => l.columnRef === columnRef(col))
                .map((link, lix) => {
                  const globalIndex = links.indexOf(link);
                  return (
                    <div
                      key={`${link.serverId ?? "new"}-${globalIndex}`}
                      className="grid grid-cols-1 gap-2 rounded-lg bg-foreground/[0.03] p-3 sm:grid-cols-2 lg:grid-cols-6"
                    >
                      <label className="text-sm font-medium text-foreground lg:col-span-2">
                        {copy(locale, "Libellé FR", "Label FR")}
                        <input
                          value={link.labelFr}
                          onChange={(e) =>
                            setLinks((prev) =>
                              prev.map((x, i) => (i === globalIndex ? { ...x, labelFr: e.target.value } : x)),
                            )
                          }
                          className={inp}
                        />
                      </label>
                      <label className="text-sm font-medium text-foreground lg:col-span-2">
                        {copy(locale, "Libellé EN", "Label EN")}
                        <input
                          value={link.labelEn}
                          onChange={(e) =>
                            setLinks((prev) =>
                              prev.map((x, i) => (i === globalIndex ? { ...x, labelEn: e.target.value } : x)),
                            )
                          }
                          className={inp}
                        />
                      </label>
                      <label className="text-sm font-medium text-foreground lg:col-span-2">
                        href
                        <input
                          value={link.href}
                          onChange={(e) =>
                            setLinks((prev) =>
                              prev.map((x, i) => (i === globalIndex ? { ...x, href: e.target.value } : x)),
                            )
                          }
                          className={inp}
                        />
                      </label>
                      <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <input
                          type="checkbox"
                          checked={link.isExternal}
                          onChange={(e) =>
                            setLinks((prev) =>
                              prev.map((x, i) =>
                                i === globalIndex ? { ...x, isExternal: e.target.checked } : x,
                              ),
                            )
                          }
                        />
                        {copy(locale, "Externe", "External")}
                      </label>
                      <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <input
                          type="checkbox"
                          checked={link.isActive}
                          onChange={(e) =>
                            setLinks((prev) =>
                              prev.map((x, i) =>
                                i === globalIndex ? { ...x, isActive: e.target.checked } : x,
                              ),
                            )
                          }
                        />
                        {copy(locale, "Actif", "Active")}
                      </label>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="self-end"
                        onClick={() => setLinks((prev) => prev.filter((_, i) => i !== globalIndex))}
                      >
                        {copy(locale, "Supprimer le lien", "Remove link")}
                      </Button>
                    </div>
                  );
                })}
              <Button type="button" variant="secondary" size="sm" onClick={() => addLink(col)}>
                {copy(locale, "Ajouter un lien", "Add link")}
              </Button>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  const ref = columnRef(col);
                  setLinks((prev) => prev.filter((l) => l.columnRef !== ref));
                  setColumns((prev) => prev.filter((_, i) => i !== colIndex));
                }}
              >
                {copy(locale, "Supprimer la colonne", "Remove column")}
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button type="button" variant="secondary" className="min-h-11 w-full sm:w-auto" onClick={addColumn}>
          {copy(locale, "Ajouter une colonne", "Add column")}
        </Button>
        <Button type="button" className="min-h-11 w-full sm:w-auto" onClick={save} disabled={saving}>
          {saving
            ? copy(locale, "Enregistrement…", "Saving…")
            : copy(locale, "Enregistrer le pied de page", "Save footer")}
        </Button>
      </div>
    </div>
  );
}
