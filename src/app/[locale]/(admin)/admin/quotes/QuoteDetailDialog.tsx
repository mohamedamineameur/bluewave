"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";

import type { AppLocale } from "@/i18n/routing";
import { Button } from "@/ui/components/Button";

import { quoteCategoryLabel, quoteStatusLabel, type QuoteItem } from "./quoteAdminTypes";

const DISPLAY_TIMEZONE = "America/Toronto";

type QuoteDetailDialogProps = {
  quote: QuoteItem | null;
  open: boolean;
  onClose: () => void;
  locale: AppLocale;
};

function copy(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
}

function isBlank(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string" && value.trim() === "") return true;
  return false;
}

function formatDateTimeInBusinessTz(iso: string, locale: AppLocale): string {
  if (isBlank(iso)) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-CA" : "en-CA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: DISPLAY_TIMEZONE,
  }).format(d);
}

function formatReceivedDate(iso: string, locale: AppLocale): string {
  if (isBlank(iso)) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-CA" : "en-CA", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-[13px] font-semibold tracking-tight text-foreground">{title}</h3>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

function HighlightCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-foreground/10 bg-surface/80 px-4 py-3 shadow-sm dark:bg-foreground/[0.07]">
      <p className="text-[11px] font-medium uppercase tracking-wide text-foreground/45">{label}</p>
      <div className="mt-1 text-[15px] font-semibold leading-snug text-foreground">{children}</div>
    </div>
  );
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg py-1 sm:flex-row sm:gap-4">
      <span className="shrink-0 text-sm text-foreground/55 sm:w-40">{label}</span>
      <span className="min-w-0 flex-1 text-sm font-medium leading-relaxed text-foreground">{children}</span>
    </div>
  );
}

function OptionalInfoRow({ label, value }: { label: string; value: ReactNode }) {
  if (isBlank(value)) return null;
  return <InfoRow label={label}>{value}</InfoRow>;
}

function TechRow({ label, value }: { label: string; value: ReactNode }) {
  if (isBlank(value)) return null;
  return (
    <div className="grid gap-1 font-mono text-[11px] sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-x-3">
      <span className="text-foreground/45">{label}</span>
      <span className="min-w-0 break-all text-foreground/80">{value}</span>
    </div>
  );
}

function requestLocaleLabel(locale: AppLocale, code: string): string {
  const c = code.trim().toLowerCase();
  if (c === "fr") return copy(locale, "Français", "French");
  if (c === "en") return copy(locale, "Anglais", "English");
  return code;
}

export function QuoteDetailDialog({ quote, open, onClose, locale }: QuoteDetailDialogProps) {
  const [techOpen, setTechOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) setTechOpen(false);
  }, [open, quote?.id]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const title = useMemo(
    () =>
      quote
        ? copy(locale, `Soumission ${quote.publicRef}`, `Quote request ${quote.publicRef}`)
        : copy(locale, "Détails de la soumission", "Quote request details"),
    [quote, locale],
  );

  if (!open || !quote) return null;

  const d = quote.detail;
  const categoryFriendly = quoteCategoryLabel(locale, d.categoryKey);
  const nameTrim = quote.name?.trim() ?? "";
  const displayName =
    nameTrim.length > 0 && nameTrim.toLowerCase() !== quote.email.toLowerCase() ? nameTrim : "";

  const techSummary = copy(
    locale,
    "Afficher les codes internes et horodatages système",
    "Show internal codes and system timestamps",
  );
  const techHide = copy(locale, "Masquer le détail technique", "Hide technical detail");

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6"
      role="presentation"
    >
      <button
        type="button"
        className="absolute inset-0 border-0 bg-black/45 p-0"
        aria-label={copy(locale, "Fermer les détails", "Close details")}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quote-detail-title"
        className="relative z-10 flex max-h-[min(92dvh,56rem)] w-full max-w-lg flex-col rounded-t-2xl border border-foreground/15 bg-background shadow-xl sm:max-w-xl sm:rounded-2xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-foreground/10 px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wide text-foreground/50">
              {copy(locale, "Demande de soumission", "Quote request")}
            </p>
            <h2 id="quote-detail-title" className="text-lg font-semibold tracking-tight text-foreground">
              {title}
            </h2>
            <p className="mt-1 text-sm text-foreground/70">
              {quoteStatusLabel(locale, quote.status)}
              <span className="text-foreground/40"> · </span>
              {categoryFriendly}
            </p>
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={onClose} className="shrink-0">
            {copy(locale, "Fermer", "Close")}
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5 sm:py-5">
          <div className="space-y-8">
            <div className="grid gap-2 sm:grid-cols-2">
              <HighlightCard label={copy(locale, "Reçue le", "Received on")}>
                {formatReceivedDate(d.createdAtIso, locale)}
              </HighlightCard>
              <HighlightCard label={copy(locale, "Type de projet", "Project type")}>
                {categoryFriendly}
              </HighlightCard>
            </div>

            <DetailSection title={copy(locale, "Demandeur", "Contact")}>
              {!isBlank(displayName) ? (
                <InfoRow label={copy(locale, "Nom", "Name")}>{displayName}</InfoRow>
              ) : null}
              <OptionalInfoRow label={copy(locale, "Courriel", "Email")} value={quote.email} />
              <OptionalInfoRow label={copy(locale, "Téléphone", "Phone")} value={d.phone} />
              {isBlank(displayName) && isBlank(quote.email) && isBlank(d.phone) ? (
                <p className="text-sm text-foreground/60">
                  {copy(locale, "Aucune coordonnée renseignée.", "No contact details on file.")}
                </p>
              ) : null}
            </DetailSection>

            <DetailSection title={copy(locale, "Demande du client", "Customer request")}>
              <div className="rounded-xl border border-foreground/10 bg-foreground/[0.02] px-3 py-3 text-sm leading-relaxed dark:bg-foreground/[0.04]">
                <p className="whitespace-pre-wrap text-foreground">{d.description}</p>
              </div>
              <OptionalInfoRow
                label={copy(locale, "Adresse ou lieu", "Address or location")}
                value={d.address}
              />
              <OptionalInfoRow
                label={copy(locale, "Préférences de date", "Preferred dates")}
                value={d.preferredDates}
              />
              <InfoRow label={copy(locale, "Langue du formulaire", "Form language")}>
                {requestLocaleLabel(locale, d.requestLocale)}
              </InfoRow>
            </DetailSection>

            {!isBlank(quote.internalNotes) ? (
              <DetailSection title={copy(locale, "Note équipe", "Team note")}>
                <div className="rounded-xl border border-foreground/10 bg-amber-500/5 px-3 py-3 text-sm leading-relaxed dark:bg-amber-500/10">
                  <p className="whitespace-pre-wrap text-foreground">{quote.internalNotes}</p>
                </div>
              </DetailSection>
            ) : null}

            <DetailSection title={copy(locale, "Suivi interne", "Internal follow-up")}>
              {!isBlank(d.assignedStaffName) ? (
                <InfoRow label={copy(locale, "Assignée à", "Assigned to")}>{d.assignedStaffName}</InfoRow>
              ) : (
                <p className="text-sm text-foreground/65">
                  {copy(
                    locale,
                    "Aucun membre de l’équipe n’est assigné à cette soumission.",
                    "No team member is assigned to this request.",
                  )}
                </p>
              )}
            </DetailSection>

            <div className="rounded-xl border border-dashed border-foreground/15 bg-foreground/[0.02] p-3 dark:bg-foreground/[0.03]">
              <button
                type="button"
                onClick={() => setTechOpen((v) => !v)}
                className="flex w-full items-center justify-between gap-2 text-left text-sm font-medium text-foreground/80 hover:text-foreground"
                aria-expanded={techOpen}
              >
                <span>{techOpen ? techHide : techSummary}</span>
                <span className="text-foreground/45" aria-hidden>
                  {techOpen ? "−" : "+"}
                </span>
              </button>
              {techOpen ? (
                <div className="mt-3 space-y-2 border-t border-foreground/10 pt-3">
                  <TechRow label={copy(locale, "ID soumission", "Quote request ID")} value={quote.id} />
                  <TechRow
                    label={copy(locale, "Code catégorie", "Category code")}
                    value={d.categoryKey}
                  />
                  <TechRow
                    label={copy(locale, "Langue (code)", "Locale code")}
                    value={d.requestLocale}
                  />
                  <TechRow
                    label={copy(locale, "Créée (fuseau Toronto)", "Created (Toronto time)")}
                    value={formatDateTimeInBusinessTz(d.createdAtIso, locale)}
                  />
                  <TechRow
                    label={copy(locale, "Mise à jour (fuseau Toronto)", "Updated (Toronto time)")}
                    value={formatDateTimeInBusinessTz(d.updatedAtIso, locale)}
                  />
                  <TechRow label={copy(locale, "Créée (UTC)", "Created (UTC)")} value={d.createdAtIso} />
                  <TechRow label={copy(locale, "Mise à jour (UTC)", "Updated (UTC)")} value={d.updatedAtIso} />
                  <TechRow
                    label={copy(locale, "Technicien (ID compte)", "Staff account ID")}
                    value={quote.assignedStaffUserId}
                  />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
