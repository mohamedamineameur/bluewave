"use client";

import { useLocale } from "next-intl";
import { useEffect, useState } from "react";

import type { AppLocale } from "@/i18n/routing";
import { Button } from "@/ui/components/Button";

import { BrandingHomePanel, CmsPagesPromo } from "./BrandingHomePanel";
import { FooterEditor } from "./FooterEditor";

type Address = { label: string; line1: string };

function copy(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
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
    <div className="mt-6 space-y-6">
      <div className="rounded-2xl border border-foreground/10 p-4 sm:mt-8 sm:p-5">
        <h2 className="text-sm font-semibold text-foreground">
          {copy(locale, "Contact affiché", "Displayed contact")}
        </h2>
        {error ? (
          <p className="mt-4 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            {error}
          </p>
        ) : null}
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="block text-sm font-medium text-foreground">
            {copy(locale, "Téléphone affiché", "Displayed phone")}
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inp} type="tel" />
          </label>
          <label className="block text-sm font-medium text-foreground">
            {copy(locale, "Courriel affiché", "Displayed email")}
            <input value={email} onChange={(e) => setEmail(e.target.value)} className={inp} type="email" />
          </label>
          <label className="block text-sm font-medium text-foreground">
            {copy(locale, "Pied de page (ligne FR)", "Footer line (FR)")}
            <input value={footerBottomFr} onChange={(e) => setFooterBottomFr(e.target.value)} className={inp} />
          </label>
          <label className="block text-sm font-medium text-foreground">
            {copy(locale, "Pied de page (ligne EN)", "Footer line (EN)")}
            <input value={footerBottomEn} onChange={(e) => setFooterBottomEn(e.target.value)} className={inp} />
          </label>
        </div>

        <div className="mt-6 space-y-3">
          <h3 className="text-xs font-medium uppercase tracking-wide text-foreground/60">
            {copy(locale, "Adresses (pied de page)", "Addresses (footer)")}
          </h3>
          {addresses.map((address, index) => (
            <div key={`${address.label}-${index}`} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                value={address.label}
                onChange={(e) =>
                  setAddresses((prev) => prev.map((a, idx) => (idx === index ? { ...a, label: e.target.value } : a)))
                }
                className="h-11 rounded-lg border border-foreground/15 bg-background px-3 text-sm"
                placeholder={copy(locale, "Libellé", "Label")}
              />
              <input
                value={address.line1}
                onChange={(e) =>
                  setAddresses((prev) => prev.map((a, idx) => (idx === index ? { ...a, line1: e.target.value } : a)))
                }
                className="h-11 rounded-lg border border-foreground/15 bg-background px-3 text-sm"
                placeholder={copy(locale, "Adresse", "Address")}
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
              : copy(locale, "Enregistrer le contact", "Save contact")}
          </Button>
        </div>
      </div>

      <FooterEditor />
      <BrandingHomePanel />
      <CmsPagesPromo />
    </div>
  );
}
