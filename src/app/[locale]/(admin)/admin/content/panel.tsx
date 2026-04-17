"use client";

import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import Link from "next/link";

import type { AppLocale } from "@/i18n/routing";
import { Button } from "@/ui/components/Button";

import { BrandingHomePanel } from "./BrandingHomePanel";
import { ContentHub } from "./ContentHub";
import { FooterEditor } from "./FooterEditor";

type Address = { label: string; line1: string };

function copy(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
}

function SectionHeader({
  step,
  title,
  description,
}: {
  step: number;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-3 sm:gap-4">
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-foreground/10 text-sm font-semibold text-foreground"
        aria-hidden="true"
      >
        {step}
      </span>
      <div className="min-w-0">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2>
        <p className="mt-1 text-sm text-foreground/75">{description}</p>
      </div>
    </div>
  );
}

export function ContentAdminPanel() {
  const locale = useLocale() as AppLocale;
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [footerBottomFr, setFooterBottomFr] = useState("");
  const [footerBottomEn, setFooterBottomEn] = useState("");
  const [addresses, setAddresses] = useState<Address[]>([{ label: "Gatineau", line1: "Gatineau, QC" }]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const inp = "mt-1 h-11 w-full rounded-lg border border-foreground/15 bg-background px-3 text-sm";

  useEffect(() => {
    fetch("/api/admin/content/site-settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!json) return;
        setPhone(json.phone ?? "");
        setEmail(json.email ?? "");
        setFooterBottomFr(json.footerBottomFr ?? "");
        setFooterBottomEn(json.footerBottomEn ?? "");
        setAddresses(json.addresses ?? []);
      })
      .catch(() =>
        setError(copy(locale, "Impossible de charger les réglages.", "Unable to load settings.")),
      );
  }, [locale]);

  async function save() {
    setSaving(true);
    setError(null);
    const response = await fetch("/api/admin/content/site-settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, email, footerBottomFr, footerBottomEn, addresses }),
    });
    setSaving(false);
    if (!response.ok) {
      setError(copy(locale, "Enregistrement impossible.", "Unable to save settings."));
    }
  }

  return (
    <div className="mt-8 space-y-10">
      <ContentHub />

      <section
        id="pages-supplementaires"
        className="scroll-mt-28 space-y-4 rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-5 sm:p-6"
        aria-labelledby="content-section-extra-pages"
      >
        <div id="content-section-extra-pages">
          <SectionHeader
            step={2}
            title={copy(locale, "Pages supplémentaires", "Extra pages")}
            description={copy(
              locale,
              "Par exemple « À propos » ou « Nos services détaillés ». Chaque page est d’abord en brouillon : cochez « Publiée », enregistrez, et le lien apparaît dans le menu du haut.",
              "For example “About” or more detail pages. Each page starts as a draft: check Published, save, then it appears in the top menu.",
            )}
          />
        </div>
        <Link href={`/${locale}/admin/content/pages`}>
          <Button className="min-h-11 w-full sm:w-auto" type="button">
            {copy(locale, "Créer ou modifier une page", "Create or edit a page")}
          </Button>
        </Link>
      </section>

      <section
        id="coordonnees"
        className="scroll-mt-28 space-y-4 rounded-2xl border border-foreground/10 p-5 sm:p-6"
        aria-labelledby="content-section-contact"
      >
        <div id="content-section-contact">
          <SectionHeader
            step={3}
            title={copy(locale, "Téléphone, courriel et lignes du bas", "Phone, email and footer lines")}
            description={copy(
              locale,
              "Ce que vos visiteurs utilisent pour vous joindre et la petite ligne de texte en bas du site (copyright, mentions, etc.).",
              "What visitors use to reach you, plus the short lines at the very bottom of the site.",
            )}
          />
        </div>
        <div className="pt-2">
          {error ? (
            <p className="mb-4 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {error}
            </p>
          ) : null}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="block text-sm font-medium text-foreground">
              {copy(locale, "Téléphone affiché", "Displayed phone")}
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inp} type="tel" />
            </label>
            <label className="block text-sm font-medium text-foreground">
              {copy(locale, "Courriel affiché", "Displayed email")}
              <input value={email} onChange={(e) => setEmail(e.target.value)} className={inp} type="email" />
            </label>
            <label className="block text-sm font-medium text-foreground">
              {copy(locale, "Pied de page : ligne (français)", "Footer line (French)")}
              <input value={footerBottomFr} onChange={(e) => setFooterBottomFr(e.target.value)} className={inp} />
            </label>
            <label className="block text-sm font-medium text-foreground">
              {copy(locale, "Pied de page : ligne (anglais)", "Footer line (English)")}
              <input value={footerBottomEn} onChange={(e) => setFooterBottomEn(e.target.value)} className={inp} />
            </label>
          </div>

          <div className="mt-6 space-y-3">
            <h3 className="text-xs font-medium uppercase tracking-wide text-foreground/60">
              {copy(locale, "Adresses raccourcies (souvent affichées avec le contact)", "Short addresses (often shown with contact)")}
            </h3>
            {addresses.map((address, index) => (
              <div key={`${address.label}-${index}`} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  value={address.label}
                  onChange={(e) =>
                    setAddresses((prev) => prev.map((a, idx) => (idx === index ? { ...a, label: e.target.value } : a)))
                  }
                  className="h-11 rounded-lg border border-foreground/15 bg-background px-3 text-sm"
                  placeholder={copy(locale, "Nom de la zone (ex. Siège)", "Area name (e.g. Head office)")}
                />
                <input
                  value={address.line1}
                  onChange={(e) =>
                    setAddresses((prev) => prev.map((a, idx) => (idx === index ? { ...a, line1: e.target.value } : a)))
                  }
                  className="h-11 rounded-lg border border-foreground/15 bg-background px-3 text-sm"
                  placeholder={copy(locale, "Adresse courte", "Short address")}
                />
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button
              variant="secondary"
              className="min-h-11 w-full sm:w-auto"
              type="button"
              onClick={() =>
                setAddresses((prev) => [...prev, { label: copy(locale, "Nouvelle zone", "New area"), line1: "" }])
              }
            >
              {copy(locale, "Ajouter une adresse", "Add address")}
            </Button>
            <Button className="min-h-11 w-full sm:w-auto" type="button" onClick={save} disabled={saving}>
              {saving
                ? copy(locale, "Enregistrement…", "Saving…")
                : copy(locale, "Enregistrer", "Save")}
            </Button>
          </div>
        </div>
      </section>

      <section
        id="pied-de-page"
        className="scroll-mt-28 space-y-4 rounded-2xl border border-foreground/10 p-5 sm:p-6"
        aria-labelledby="content-section-footer"
      >
        <div id="content-section-footer">
          <SectionHeader
            step={4}
            title={copy(locale, "Colonnes et liens du pied de page", "Footer columns and links")}
            description={copy(
              locale,
              "Les blocs en bas de chaque page : titres de colonnes et liens (vers une page du site ou un site externe).",
              "The blocks at the bottom of every page: column titles and links (internal or external).",
            )}
          />
        </div>
        <FooterEditor />
      </section>

      <details className="scroll-mt-28 rounded-2xl border border-foreground/10 p-4 sm:p-5">
        <summary className="cursor-pointer list-none text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
          <span className="underline-offset-2 hover:underline">
            {copy(
              locale,
              "Réglages avancés : anciennes couleurs et texte d’accueil (optionnel)",
              "Advanced: legacy colors and home text (optional)",
            )}
          </span>
        </summary>
        <p className="mt-3 text-sm text-foreground/75">
          {copy(
            locale,
            "Pour l’apparence et la page d’accueil, utilisez surtout l’éditeur visuel (carte 1 ci-dessus). Cette section sert si vous avez encore besoin des anciens champs techniques.",
            "For look and home page, prefer the visual editor (card 1 above). Open this only if you still need the older fields.",
          )}
        </p>
        <BrandingHomePanel embedded />
      </details>
    </div>
  );
}
