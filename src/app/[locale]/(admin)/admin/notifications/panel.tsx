"use client";

import { useLocale } from "next-intl";
import { useEffect, useState } from "react";

import type { AppLocale } from "@/i18n/routing";
import { Button } from "@/ui/components/Button";

import {
  bodyEditorHint,
  channelDisplayLabel,
  collectPlaceholdersFromTemplate,
  extractPlaceholderKeys,
  pendingSendBannerCopy,
  placeholderFriendlyName,
  previewSampleDisclaimer,
  previewTemplateText,
  templateTitle,
  templateUsage,
} from "./templatePresentation";

type Template = {
  id: string;
  key: string;
  channel: string;
  subjectFr: string | null;
  subjectEn: string | null;
  bodyFr: string;
  bodyEn: string;
};

function copy(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
}

type TemplateField = "subjectFr" | "subjectEn" | "bodyFr" | "bodyEn";

export function NotificationsAdminPanel() {
  const locale = useLocale() as AppLocale;
  const [items, setItems] = useState<Template[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const fieldClass = "h-11 w-full rounded-lg border border-foreground/15 bg-background px-3 text-sm";
  const areaClass =
    "min-h-[6rem] w-full rounded-lg border border-foreground/15 bg-background px-3 py-2 text-sm";
  const previewBoxClass =
    "mt-2 rounded-lg border border-dashed border-foreground/20 bg-foreground/[0.02] px-3 py-2";

  function appendToken(itemId: string, field: TemplateField, token: string) {
    const suffix = `{{${token}}}`;
    setItems((prev) =>
      prev.map((p) => {
        if (p.id !== itemId) return p;
        const raw = p[field];
        const base = typeof raw === "string" ? raw : "";
        const spacer = base.length > 0 && !/\s$/.test(base) ? " " : "";
        const next = base + spacer + suffix;
        if (field === "subjectFr" || field === "subjectEn") {
          return { ...p, [field]: next || null };
        }
        return { ...p, [field]: next };
      }),
    );
  }

  useEffect(() => {
    fetch("/api/admin/notifications/templates")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => setItems(json?.items ?? []))
      .catch(() =>
        setError(copy(locale, "Impossible de charger les modèles.", "Unable to load templates.")),
      );
  }, [locale]);

  async function save(item: Template) {
    setBusy(item.id);
    setError(null);
    const response = await fetch("/api/admin/notifications/templates", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    });
    setBusy(null);
    if (!response.ok) {
      setError(copy(locale, "La mise à jour du modèle a échoué.", "Template update failed."));
    }
  }

  async function runWorker() {
    setBusy("run");
    setError(null);
    const response = await fetch("/api/admin/notifications/run", { method: "POST" });
    setBusy(null);
    if (!response.ok) {
      setError(
        copy(locale, "L’envoi des notifications n’a pas pu être lancé.", "Could not run notification sender."),
      );
    }
  }

  return (
    <div className="mt-6 space-y-4 sm:mt-8">
      <div className="flex flex-col gap-4 rounded-2xl border border-foreground/10 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl text-sm text-foreground/80">{pendingSendBannerCopy(locale)}</p>
        <Button onClick={runWorker} disabled={busy === "run"} className="min-h-11 w-full shrink-0 sm:w-auto">
          {busy === "run"
            ? copy(locale, "Exécution…", "Running…")
            : copy(locale, "Lancer les envois en attente", "Send pending notifications")}
        </Button>
      </div>
      {error ? (
        <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</p>
      ) : null}
      <div className="grid gap-4">
        {items.map((item) => {
          const placeholders = collectPlaceholdersFromTemplate(item);
          return (
            <div key={item.id} className="rounded-2xl border border-foreground/10 p-4 sm:p-5">
              <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold leading-snug text-foreground">
                    {templateTitle(item.key, locale)}
                  </h2>
                  <p className="mt-1 max-w-2xl text-sm text-foreground/80">{templateUsage(item.key, locale)}</p>
                </div>
                <span className="shrink-0 rounded-full border border-foreground/15 bg-foreground/5 px-3 py-1 text-xs font-medium text-foreground/90">
                  {channelDisplayLabel(item.channel, locale)}
                </span>
              </div>
              <details className="mb-4 text-xs text-foreground/55">
                <summary className="cursor-pointer select-none">
                  {copy(locale, "Identifiant technique (support)", "Technical id (support)")}
                </summary>
                <code className="mt-1 block break-all font-mono text-[11px] text-foreground/70">{item.key}</code>
              </details>
              {placeholders.length > 0 ? (
                <div className="mb-4 rounded-xl border border-foreground/10 bg-foreground/[0.03] p-3">
                  <p className="text-xs font-medium text-foreground/75">
                    {copy(locale, "Champs remplis automatiquement dans ce texte", "Auto-filled fields in this message")}
                  </p>
                  <ul className="mt-2 space-y-3 text-sm text-foreground/90">
                    {placeholders.map((ph) => (
                      <li key={ph}>
                        <div className="font-medium text-foreground">{placeholderFriendlyName(ph, locale)}</div>
                        <code className="mt-0.5 block font-mono text-[11px] text-foreground/55">{`{{${ph}}}`}</code>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <p className="mb-3 text-sm text-foreground/75">{bodyEditorHint(locale)}</p>
              <p className="mb-3 text-xs text-foreground/60">{previewSampleDisclaimer(locale)}</p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-foreground/65">
                    {copy(locale, "Objet (FR)", "Subject (FR)")}
                  </label>
                  <input
                    value={item.subjectFr ?? ""}
                    onChange={(event) =>
                      setItems((prev) =>
                        prev.map((p) => (p.id === item.id ? { ...p, subjectFr: event.target.value || null } : p)),
                      )
                    }
                    className={`mt-1 ${fieldClass}`}
                  />
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="min-h-9 text-xs"
                      onClick={() => appendToken(item.id, "subjectFr", "publicRef")}
                    >
                      {copy(locale, "Insérer la référence", "Insert reference")}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="min-h-9 text-xs"
                      onClick={() => appendToken(item.id, "subjectFr", "scheduledStart")}
                    >
                      {copy(locale, "Insérer la date du rendez-vous", "Insert appointment date")}
                    </Button>
                  </div>
                  {extractPlaceholderKeys(item.subjectFr ?? "").length > 0 ? (
                    <div className={previewBoxClass}>
                      <p className="text-xs font-medium text-foreground/65">
                        {copy(locale, "Aperçu (exemple)", "Sample preview")}
                      </p>
                      <p className="mt-1 text-sm text-foreground">
                        {previewTemplateText(item.subjectFr ?? "", locale)}
                      </p>
                    </div>
                  ) : null}
                </div>
                <div>
                  <label className="text-xs font-medium text-foreground/65">
                    {copy(locale, "Objet (EN)", "Subject (EN)")}
                  </label>
                  <input
                    value={item.subjectEn ?? ""}
                    onChange={(event) =>
                      setItems((prev) =>
                        prev.map((p) => (p.id === item.id ? { ...p, subjectEn: event.target.value || null } : p)),
                      )
                    }
                    className={`mt-1 ${fieldClass}`}
                  />
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="min-h-9 text-xs"
                      onClick={() => appendToken(item.id, "subjectEn", "publicRef")}
                    >
                      {copy(locale, "Insérer la référence", "Insert reference")}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="min-h-9 text-xs"
                      onClick={() => appendToken(item.id, "subjectEn", "scheduledStart")}
                    >
                      {copy(locale, "Insérer la date du rendez-vous", "Insert appointment date")}
                    </Button>
                  </div>
                  {extractPlaceholderKeys(item.subjectEn ?? "").length > 0 ? (
                    <div className={previewBoxClass}>
                      <p className="text-xs font-medium text-foreground/65">
                        {copy(locale, "Aperçu (exemple)", "Sample preview")}
                      </p>
                      <p className="mt-1 text-sm text-foreground">
                        {previewTemplateText(item.subjectEn ?? "", locale)}
                      </p>
                    </div>
                  ) : null}
                </div>
                <div className="md:col-span-1">
                  <label className="text-xs font-medium text-foreground/65">
                    {copy(locale, "Corps (FR)", "Body (FR)")}
                  </label>
                  <textarea
                    value={item.bodyFr}
                    onChange={(event) =>
                      setItems((prev) =>
                        prev.map((p) => (p.id === item.id ? { ...p, bodyFr: event.target.value } : p)),
                      )
                    }
                    rows={5}
                    className={`mt-1 ${areaClass}`}
                  />
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="min-h-9 text-xs"
                      onClick={() => appendToken(item.id, "bodyFr", "publicRef")}
                    >
                      {copy(locale, "Insérer la référence", "Insert reference")}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="min-h-9 text-xs"
                      onClick={() => appendToken(item.id, "bodyFr", "scheduledStart")}
                    >
                      {copy(locale, "Insérer la date du rendez-vous", "Insert appointment date")}
                    </Button>
                  </div>
                  {extractPlaceholderKeys(item.bodyFr).length > 0 ? (
                    <div className={previewBoxClass}>
                      <p className="text-xs font-medium text-foreground/65">
                        {copy(locale, "Aperçu (exemple)", "Sample preview")}
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                        {previewTemplateText(item.bodyFr, locale)}
                      </p>
                    </div>
                  ) : null}
                </div>
                <div className="md:col-span-1">
                  <label className="text-xs font-medium text-foreground/65">
                    {copy(locale, "Corps (EN)", "Body (EN)")}
                  </label>
                  <textarea
                    value={item.bodyEn}
                    onChange={(event) =>
                      setItems((prev) =>
                        prev.map((p) => (p.id === item.id ? { ...p, bodyEn: event.target.value } : p)),
                      )
                    }
                    rows={5}
                    className={`mt-1 ${areaClass}`}
                  />
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="min-h-9 text-xs"
                      onClick={() => appendToken(item.id, "bodyEn", "publicRef")}
                    >
                      {copy(locale, "Insérer la référence", "Insert reference")}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="min-h-9 text-xs"
                      onClick={() => appendToken(item.id, "bodyEn", "scheduledStart")}
                    >
                      {copy(locale, "Insérer la date du rendez-vous", "Insert appointment date")}
                    </Button>
                  </div>
                  {extractPlaceholderKeys(item.bodyEn).length > 0 ? (
                    <div className={previewBoxClass}>
                      <p className="text-xs font-medium text-foreground/65">
                        {copy(locale, "Aperçu (exemple)", "Sample preview")}
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                        {previewTemplateText(item.bodyEn, locale)}
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>
              <div className="mt-4">
                <Button
                  size="sm"
                  className="min-h-11 w-full sm:w-auto"
                  onClick={() => save(item)}
                  disabled={busy === item.id}
                >
                  {busy === item.id
                    ? copy(locale, "Enregistrement…", "Saving…")
                    : copy(locale, "Enregistrer ce modèle", "Save template")}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
