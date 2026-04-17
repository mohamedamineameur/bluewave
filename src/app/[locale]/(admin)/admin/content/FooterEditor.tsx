"use client";

import { useLocale } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";

import type { AppLocale } from "@/i18n/routing";
import type { LocalizedPathKey } from "@/i18n/paths";
import { Button } from "@/ui/components/Button";

import {
  FOOTER_DESTINATION_CUSTOM,
  FOOTER_LINK_PRESETS,
  detectPresetFromHref,
  hrefForPreset,
} from "./footerEditorConstants";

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
  draftId: string;
  serverId: string | null;
  titleFr: string;
  titleEn: string;
  isActive: boolean;
};

type LinkDraft = {
  draftId: string;
  serverId: string | null;
  columnRef: string;
  labelFr: string;
  labelEn: string;
  href: string;
  destinationKey: LocalizedPathKey | typeof FOOTER_DESTINATION_CUSTOM;
  isActive: boolean;
};

function slugify(raw: string): string {
  const s = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (s.length >= 2) return s.slice(0, 64);
  return `col-${crypto.randomUUID().slice(0, 8)}`;
}

function assignUniqueSlugs(columns: ColumnDraft[]): string[] {
  const bases = columns.map((c) => slugify(c.titleFr.trim() || c.titleEn.trim() || "colonne"));
  const used = new Set<string>();
  const out: string[] = [];
  for (const base of bases) {
    let candidate = base.length >= 2 ? base : `col-${crypto.randomUUID().slice(0, 8)}`;
    let n = 2;
    while (used.has(candidate)) {
      const suffix = `-${n++}`;
      candidate = (base.slice(0, Math.max(0, 64 - suffix.length)) + suffix).slice(0, 64);
    }
    used.add(candidate);
    out.push(candidate);
  }
  return out;
}

function inferIsExternal(href: string): boolean {
  return /^https?:\/\//i.test(href.trim());
}

export function FooterEditor() {
  const locale = useLocale() as AppLocale;
  const [labelLang, setLabelLang] = useState<"fr" | "en">("fr");
  const [columns, setColumns] = useState<ColumnDraft[]>([]);
  const [links, setLinks] = useState<LinkDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const inp = "mt-1.5 h-11 w-full rounded-lg border border-foreground/15 bg-background px-3 text-sm";
  const labelSm = "block text-sm font-medium text-foreground";
  const help = "mt-1 text-xs text-foreground/65";

  const activeColumns = useMemo(() => columns.filter((c) => c.isActive), [columns]);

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
            draftId: c.id,
            serverId: c.id,
            titleFr: c.titleFr,
            titleEn: c.titleEn,
            isActive: c.isActive,
          })),
        );
        setLinks(
          ln.map((l) => ({
            draftId: l.id,
            serverId: l.id,
            columnRef: l.footerColumnId,
            labelFr: l.labelFr,
            labelEn: l.labelEn,
            href: l.href,
            destinationKey: detectPresetFromHref(l.href),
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

  function resolveFooterColumnIdForPayload(link: LinkDraft, columnSlugs: string[]): string | null {
    const col = columns.find((c) => c.draftId === link.columnRef);
    if (!col) return null;
    const idx = columns.indexOf(col);
    if (idx < 0) return null;
    if (col.serverId) return col.serverId;
    return columnSlugs[idx] ?? null;
  }

  async function save() {
    setSaving(true);
    setError(null);

    for (const c of columns) {
      if (!c.titleFr.trim() || !c.titleEn.trim()) {
        setError(
          copy(
            locale,
            "Chaque colonne doit avoir un titre en français et en anglais (onglets ci-dessus).",
            "Each column needs a title in French and English (use the tabs above).",
          ),
        );
        setSaving(false);
        return;
      }
    }

    const columnSlugs = assignUniqueSlugs(columns);

    for (const l of links) {
      if (!l.labelFr.trim() || !l.labelEn.trim()) {
        setError(
          copy(
            locale,
            "Chaque lien doit avoir un texte en français et en anglais.",
            "Each link needs text in French and English.",
          ),
        );
        setSaving(false);
        return;
      }
      if (!l.href.trim()) {
        setError(
          copy(locale, "Chaque lien doit avoir une destination ou une adresse.", "Each link needs a destination or address."),
        );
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

    for (let ci = 0; ci < columns.length; ci++) {
      const c = columns[ci]!;
      const forCol = links.filter((l) => l.columnRef === c.draftId);
      for (const l of forCol) {
        const footerColumnId = resolveFooterColumnIdForPayload(l, columnSlugs);
        if (!footerColumnId) continue;
        linksOrderedPayload.push({
          id: null,
          footerColumnId,
          labelFr: l.labelFr.trim(),
          labelEn: l.labelEn.trim(),
          href: l.href.trim(),
          position: position++,
          isExternal: inferIsExternal(l.href),
          isActive: l.isActive,
        });
      }
    }

    const payload = {
      columns: columns.map((c, i) => ({
        id: c.serverId,
        slug: columnSlugs[i]!,
        titleFr: c.titleFr.trim(),
        titleEn: c.titleEn.trim(),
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
      const body = await response.json().catch(() => ({}));
      if ((body as { error?: string }).error === "validation_failed") {
        setError(
          copy(
            locale,
            "Données invalides : vérifiez que chaque titre et chaque texte de lien sont remplis, et que les adresses ne dépassent pas la limite.",
            "Invalid data: ensure every title and link text is filled, and addresses are not too long.",
          ),
        );
        return;
      }
      setError(copy(locale, "Enregistrement du pied de page impossible.", "Unable to save footer."));
      return;
    }
    load();
  }

  function addColumn() {
    setColumns((prev) => [
      ...prev,
      {
        draftId: crypto.randomUUID(),
        serverId: null,
        titleFr: copy(locale, "Nouvelle colonne", "New column"),
        titleEn: "New column",
        isActive: true,
      },
    ]);
  }

  function addLink(col: ColumnDraft) {
    const pathKey: LocalizedPathKey = "home";
    const h = hrefForPreset(labelLang, pathKey);
    setLinks((prev) => [
      ...prev,
      {
        draftId: crypto.randomUUID(),
        serverId: null,
        columnRef: col.draftId,
        labelFr: copy(locale, "Nouveau lien", "New link"),
        labelEn: "New link",
        href: h,
        destinationKey: pathKey,
        isActive: true,
      },
    ]);
  }

  function moveColumn(index: number, delta: number) {
    const j = index + delta;
    if (j < 0 || j >= columns.length) return;
    setColumns((prev) => {
      const next = [...prev];
      [next[index], next[j]] = [next[j]!, next[index]!];
      return next;
    });
  }

  function linkIndicesForColumn(columnDraftId: string): number[] {
    return links.map((l, i) => (l.columnRef === columnDraftId ? i : -1)).filter((i) => i >= 0);
  }

  function moveLink(globalIndex: number, delta: number) {
    const link = links[globalIndex];
    if (!link) return;
    const idxs = linkIndicesForColumn(link.columnRef);
    const pos = idxs.indexOf(globalIndex);
    const swapIdx = idxs[pos + delta];
    if (swapIdx === undefined) return;
    setLinks((prev) => {
      const next = [...prev];
      [next[globalIndex], next[swapIdx]] = [next[swapIdx]!, next[globalIndex]!];
      return next;
    });
  }

  function applyDestination(
    globalIndex: number,
    key: LocalizedPathKey | typeof FOOTER_DESTINATION_CUSTOM,
  ) {
    setLinks((prev) =>
      prev.map((x, i) => {
        if (i !== globalIndex) return x;
        if (key === FOOTER_DESTINATION_CUSTOM) {
          return { ...x, destinationKey: FOOTER_DESTINATION_CUSTOM };
        }
        return {
          ...x,
          destinationKey: key,
          href: hrefForPreset(labelLang, key),
        };
      }),
    );
  }

  function removeColumn(colIndex: number) {
    const col = columns[colIndex];
    if (!col) return;
    setLinks((prev) => prev.filter((l) => l.columnRef !== col.draftId));
    setColumns((prev) => prev.filter((_, i) => i !== colIndex));
  }

  if (loading) {
    return (
      <p className="text-sm text-foreground/70">
        {copy(locale, "Chargement du pied de page…", "Loading footer…")}
      </p>
    );
  }

  return (
    <div className="space-y-6 pt-2">
      <p className="text-sm text-foreground/80">
        {copy(
          locale,
          "Modifiez les titres et les liens comme vos visiteurs les verront. Utilisez les onglets pour le français et l’anglais.",
          "Edit headings and links as visitors will see them. Use the tabs for French and English.",
        )}
      </p>

      <div
        className="rounded-xl border border-foreground/10 bg-foreground/[0.03] p-4"
        aria-label={copy(locale, "Aperçu du pied de page", "Footer preview")}
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-foreground/55">
          {copy(locale, "Aperçu (simplifié)", "Simplified preview")}
        </p>
        <div className="mt-3 grid gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
          {activeColumns.slice(0, 4).map((c) => (
            <div key={c.draftId} className="min-w-0">
              <p className="truncate font-semibold text-foreground">
                {labelLang === "fr" ? c.titleFr : c.titleEn}
              </p>
              <ul className="mt-2 space-y-1 text-foreground/70">
                {links
                  .filter((l) => l.columnRef === c.draftId && l.isActive)
                  .map((l) => (
                    <li key={l.draftId} className="truncate">
                      {labelLang === "fr" ? l.labelFr : l.labelEn}
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 rounded-lg border border-foreground/10 p-1">
        <button
          type="button"
          onClick={() => setLabelLang("fr")}
          className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
            labelLang === "fr"
              ? "bg-foreground text-background"
              : "text-foreground/80 hover:bg-foreground/5"
          }`}
        >
          Français
        </button>
        <button
          type="button"
          onClick={() => setLabelLang("en")}
          className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
            labelLang === "en"
              ? "bg-foreground text-background"
              : "text-foreground/80 hover:bg-foreground/5"
          }`}
        >
          English
        </button>
      </div>

      <p className={help}>
        {copy(
          locale,
          "Pour chaque colonne et chaque lien : remplissez le texte sous « Français », puis sous « English ». Les pages prédéfinies utilisent la langue choisie au moment où vous sélectionnez la destination (/fr/… ou /en/…). Pour la même page dans les deux langues : deux liens, ou « Autre adresse ».",
          "For each column and link: fill text under Français, then under English. Presets use the language active when you pick the destination. For the same page in both languages: two links, or Other address.",
        )}
      </p>

      {error ? (
        <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</p>
      ) : null}

      <div className="space-y-6">
        {columns.map((col, colIndex) => {
          return (
            <div
              key={col.draftId}
              className="rounded-xl border border-foreground/10 bg-foreground/[0.02] p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-foreground/55">
                  {copy(locale, "Colonne", "Column")} {colIndex + 1}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="secondary" size="sm" onClick={() => moveColumn(colIndex, -1)}>
                    {copy(locale, "Monter la colonne", "Move column up")}
                  </Button>
                  <Button type="button" variant="secondary" size="sm" onClick={() => moveColumn(colIndex, 1)}>
                    {copy(locale, "Descendre la colonne", "Move column down")}
                  </Button>
                </div>
              </div>

              <div className="mt-4 space-y-4">
                {labelLang === "fr" ? (
                  <label className={labelSm}>
                    {copy(locale, "Titre affiché aux visiteurs (français)", "Heading shown to visitors (French)")}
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
                ) : (
                  <label className={labelSm}>
                    {copy(locale, "Heading shown to visitors (English)", "Heading shown to visitors (English)")}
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
                )}

                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <input
                    type="checkbox"
                    checked={col.isActive}
                    onChange={(e) =>
                      setColumns((prev) =>
                        prev.map((c, i) => (i === colIndex ? { ...c, isActive: e.target.checked } : c)),
                      )
                    }
                  />
                  {copy(locale, "Afficher cette colonne sur le site", "Show this column on the site")}
                </label>
              </div>

              <div className="mt-5 space-y-4 border-t border-foreground/10 pt-4">
                <p className="text-sm font-semibold text-foreground">
                  {copy(locale, "Liens sous ce titre", "Links under this heading")}
                </p>
                {links
                  .filter((l) => l.columnRef === col.draftId)
                  .map((link) => {
                    const globalIndex = links.indexOf(link);
                    return (
                      <div
                        key={link.draftId}
                        className="space-y-3 rounded-lg border border-foreground/10 bg-background p-4"
                      >
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => moveLink(globalIndex, -1)}
                          >
                            {copy(locale, "Monter le lien", "Move link up")}
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => moveLink(globalIndex, 1)}
                          >
                            {copy(locale, "Descendre le lien", "Move link down")}
                          </Button>
                        </div>
                        {labelLang === "fr" ? (
                          <label className={labelSm}>
                            {copy(locale, "Texte du lien (français)", "Link text (French)")}
                            <input
                              value={link.labelFr}
                              onChange={(e) =>
                                setLinks((prev) =>
                                  prev.map((x, i) =>
                                    i === globalIndex ? { ...x, labelFr: e.target.value } : x,
                                  ),
                                )
                              }
                              className={inp}
                            />
                          </label>
                        ) : (
                          <label className={labelSm}>
                            {copy(locale, "Link text (English)", "Link text (English)")}
                            <input
                              value={link.labelEn}
                              onChange={(e) =>
                                setLinks((prev) =>
                                  prev.map((x, i) =>
                                    i === globalIndex ? { ...x, labelEn: e.target.value } : x,
                                  ),
                                )
                              }
                              className={inp}
                            />
                          </label>
                        )}

                        <label className={labelSm}>
                          {copy(locale, "Où mène ce lien ?", "Where does this link go?")}
                          <select
                            value={link.destinationKey}
                            onChange={(e) => {
                              const v = e.target.value as LocalizedPathKey | typeof FOOTER_DESTINATION_CUSTOM;
                              applyDestination(globalIndex, v);
                            }}
                            className={inp}
                          >
                            {FOOTER_LINK_PRESETS.map((p) => (
                              <option key={p.pathKey} value={p.pathKey}>
                                {labelLang === "fr" ? p.labelFr : p.labelEn}
                              </option>
                            ))}
                            <option value={FOOTER_DESTINATION_CUSTOM}>
                              {copy(locale, "Autre adresse (saisie libre)", "Other address (type yourself)")}
                            </option>
                          </select>
                        </label>

                        {(link.destinationKey === FOOTER_DESTINATION_CUSTOM ||
                          inferIsExternal(link.href)) && (
                          <label className={labelSm}>
                            {copy(
                              locale,
                              "Adresse complète (/fr/…, /en/… ou https://…)",
                              "Full address (/fr/…, /en/… or https://…)",
                            )}
                            <input
                              value={link.href}
                              onChange={(e) =>
                                setLinks((prev) =>
                                  prev.map((x, i) =>
                                    i === globalIndex
                                      ? {
                                          ...x,
                                          href: e.target.value,
                                          destinationKey: FOOTER_DESTINATION_CUSTOM,
                                        }
                                      : x,
                                  ),
                                )
                              }
                              className={inp}
                            />
                          </label>
                        )}

                        {link.destinationKey !== FOOTER_DESTINATION_CUSTOM &&
                        !inferIsExternal(link.href) ? (
                          <p className={help}>
                            {copy(locale, "Adresse générée : ", "Generated address: ")}
                            <code className="rounded bg-foreground/10 px-1">{link.href}</code>
                          </p>
                        ) : inferIsExternal(link.href) ? (
                          <p className={help}>
                            {copy(locale, "Lien externe détecté automatiquement.", "Detected as external link.")}
                          </p>
                        ) : null}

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
                          {copy(locale, "Afficher ce lien sur le site", "Show this link on the site")}
                        </label>

                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setLinks((prev) => prev.filter((_, i) => i !== globalIndex))}
                        >
                          {copy(locale, "Retirer ce lien", "Remove this link")}
                        </Button>
                      </div>
                    );
                  })}
                <Button type="button" variant="secondary" size="sm" onClick={() => addLink(col)}>
                  {copy(locale, "Ajouter un lien sous ce titre", "Add a link under this heading")}
                </Button>
              </div>

              <div className="mt-4 border-t border-foreground/10 pt-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => removeColumn(colIndex)}>
                  {copy(locale, "Supprimer toute cette colonne", "Delete this entire column")}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button type="button" variant="secondary" className="min-h-11 w-full sm:w-auto" onClick={addColumn}>
          {copy(locale, "Ajouter une colonne", "Add a column")}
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
