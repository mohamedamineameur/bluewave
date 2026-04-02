"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";

import type { AppLocale } from "@/i18n/routing";
import { formatDurationMinutes, formatMoney } from "@/lib/localeFormat";
import { Button } from "@/ui/components/Button";

import type { BookingRow, BookingStatus } from "./bookingsFilter";

const DISPLAY_TIMEZONE = "America/Toronto";

type BookingDetailDialogProps = {
  booking: BookingRow | null;
  open: boolean;
  onClose: () => void;
  locale: AppLocale;
  statusLabel: (status: BookingStatus) => string;
  formatSlot: (startIso: string, endIso: string) => string;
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

function countryLabel(code: string, locale: AppLocale): string {
  const c = code.trim().toUpperCase();
  if (c === "CA") return copy(locale, "Canada", "Canada");
  if (c === "US") return copy(locale, "États-Unis", "United States");
  return code;
}

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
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
      <span className="shrink-0 text-sm text-foreground/55 sm:w-36">{label}</span>
      <span className="min-w-0 flex-1 text-sm font-medium text-foreground">{children}</span>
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
    <div className="grid gap-1 font-mono text-[11px] sm:grid-cols-[minmax(0,10rem)_1fr] sm:gap-x-3">
      <span className="text-foreground/45">{label}</span>
      <span className="min-w-0 break-all text-foreground/80">{value}</span>
    </div>
  );
}

export function BookingDetailDialog({
  booking,
  open,
  onClose,
  locale,
  statusLabel,
  formatSlot,
}: BookingDetailDialogProps) {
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
  }, [open, booking?.id]);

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
      booking
        ? copy(locale, `Rendez-vous ${booking.publicRef}`, `Appointment ${booking.publicRef}`)
        : copy(locale, "Détails du rendez-vous", "Appointment details"),
    [booking, locale],
  );

  if (!open || !booking) return null;

  const d = booking.detail;
  const serviceTitleLocalized =
    locale === "fr"
      ? (d.serviceTitleFr || d.serviceTitleEn)
      : (d.serviceTitleEn || d.serviceTitleFr);
  const serviceDesc =
    locale === "fr"
      ? (d.serviceDescriptionFr ?? d.serviceDescriptionEn)
      : (d.serviceDescriptionEn ?? d.serviceDescriptionFr);
  const categoryTitleLocalized =
    locale === "fr"
      ? (d.serviceCategoryTitleFr || d.serviceCategoryTitleEn)
      : (d.serviceCategoryTitleEn || d.serviceCategoryTitleFr);

  const nameFromParts = [d.clientFirstName, d.clientLastName]
    .filter((s) => s && String(s).trim())
    .join(" ")
    .trim();
  const nameFromProfile = booking.clientName?.trim() ?? "";
  const displayName =
    nameFromParts ||
    (nameFromProfile.length > 0 && nameFromProfile.toLowerCase() !== d.clientEmail.toLowerCase()
      ? nameFromProfile
      : "");

  const addressLines = [d.addressLine1, d.addressLine2].filter((line) => !isBlank(line));

  const postalDisplay = d.addressPostalCode?.trim();
  const cityLineParts = [d.addressCity, d.addressRegion].filter((p) => !isBlank(p));
  const cityLine =
    cityLineParts.length > 0
      ? `${cityLineParts.join(", ")}${postalDisplay ? ` ${postalDisplay}` : ""}`.trim()
      : postalDisplay || null;

  const techSummary = copy(
    locale,
    "Afficher les codes internes, fuseau horaire exact et horodatages bruts",
    "Show internal codes, exact timezone, and raw timestamps",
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
        aria-labelledby="booking-detail-title"
        className="relative z-10 flex max-h-[min(92dvh,56rem)] w-full max-w-lg flex-col rounded-t-2xl border border-foreground/15 bg-background shadow-xl sm:max-w-xl sm:rounded-2xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-foreground/10 px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wide text-foreground/50">
              {copy(locale, "Réservation", "Booking")}
            </p>
            <h2 id="booking-detail-title" className="text-lg font-semibold tracking-tight text-foreground">
              {title}
            </h2>
            <p className="mt-1 text-sm text-foreground/70">
              {statusLabel(booking.status)}
              <span className="text-foreground/40"> · </span>
              {categoryTitleLocalized}
            </p>
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={onClose} className="shrink-0">
            {copy(locale, "Fermer", "Close")}
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5 sm:py-5">
          <div className="space-y-8">
            <div className="grid gap-2 sm:grid-cols-2">
              <HighlightCard label={copy(locale, "Date et heure", "Date and time")}>
                {formatSlot(booking.scheduledStartIso, booking.scheduledEndIso)}
              </HighlightCard>
              <HighlightCard label={copy(locale, "Prestation", "Service")}>
                {serviceTitleLocalized}
              </HighlightCard>
            </div>

            <DetailSection title={copy(locale, "Client", "Customer")}>
              {!isBlank(displayName) ? (
                <InfoRow label={copy(locale, "Nom", "Name")}>{displayName}</InfoRow>
              ) : null}
              <OptionalInfoRow label={copy(locale, "Courriel", "Email")} value={d.clientEmail} />
              {isBlank(displayName) && isBlank(d.clientEmail) ? (
                <p className="text-sm text-foreground/60">
                  {copy(locale, "Aucune coordonnée client renseignée.", "No customer contact on file.")}
                </p>
              ) : null}
            </DetailSection>

            <DetailSection title={copy(locale, "Lieu de l’intervention", "Work site")}>
              {addressLines.length > 0 ? (
                <div className="rounded-xl border border-foreground/10 bg-foreground/[0.02] px-3 py-3 text-sm leading-relaxed dark:bg-foreground/[0.04]">
                  {addressLines.map((line, i) => (
                    <p key={i} className="font-medium text-foreground">
                      {line}
                    </p>
                  ))}
                  {!isBlank(cityLine) ? <p className="mt-2 text-foreground/85">{cityLine}</p> : null}
                  {!isBlank(d.addressCountry) ? (
                    <p className="mt-1 text-foreground/70">{countryLabel(d.addressCountry, locale)}</p>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm text-foreground/60">{copy(locale, "Adresse non renseignée.", "No address on file.")}</p>
              )}
            </DetailSection>

            <DetailSection title={copy(locale, "Détails du service", "Service details")}>
              <InfoRow label={copy(locale, "Famille", "Category")}>{categoryTitleLocalized}</InfoRow>
              <InfoRow label={copy(locale, "Durée prévue", "Planned duration")}>
                {formatDurationMinutes(d.serviceBaseDurationMin, locale)}
              </InfoRow>
              <InfoRow label={copy(locale, "Tarif catalogue", "List price")}>
                {formatMoney(d.serviceBasePriceCents, d.serviceCurrency, locale)}
              </InfoRow>
              <OptionalInfoRow
                label={copy(locale, "Description", "Description")}
                value={isBlank(serviceDesc) ? null : serviceDesc}
              />
              {!d.serviceIsActive ? (
                <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-900 dark:text-amber-200">
                  {copy(
                    locale,
                    "Cette prestation est marquée inactive dans le catalogue.",
                    "This service is marked inactive in the catalog.",
                  )}
                </p>
              ) : null}
            </DetailSection>

            {!isBlank(d.notesClient) || !isBlank(d.notesInternal) ? (
              <DetailSection title={copy(locale, "Notes", "Notes")}>
                <OptionalInfoRow label={copy(locale, "Message du client", "Customer message")} value={d.notesClient} />
                <OptionalInfoRow label={copy(locale, "Note équipe", "Team note")} value={d.notesInternal} />
              </DetailSection>
            ) : null}

            <DetailSection title={copy(locale, "Technicien", "Technician")}>
              {!isBlank(d.assignedStaffName) ? (
                <InfoRow label={copy(locale, "Assigné à", "Assigned to")}>{d.assignedStaffName}</InfoRow>
              ) : (
                <p className="text-sm text-foreground/65">
                  {copy(
                    locale,
                    "Personne n’est encore assignée à ce rendez-vous.",
                    "No one is assigned to this appointment yet.",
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
                  <TechRow label={copy(locale, "ID réservation", "Booking ID")} value={booking.id} />
                  <TechRow label={copy(locale, "ID client (compte)", "Client account ID")} value={d.clientUserId} />
                  <TechRow label={copy(locale, "ID adresse", "Address ID")} value={d.addressId} />
                  <TechRow label={copy(locale, "ID prestation", "Service offering ID")} value={booking.serviceOfferingId} />
                  <TechRow label={copy(locale, "Identifiant URL (slug)", "URL slug")} value={d.serviceSlug} />
                  <TechRow
                    label={copy(locale, "Code catégorie", "Category code")}
                    value={d.serviceCategoryKey}
                  />
                  <TechRow label={copy(locale, "ID catégorie", "Category ID")} value={d.serviceCategoryId} />
                  <TechRow
                    label={copy(locale, "Début (fuseau Toronto)", "Start (Toronto time)")}
                    value={formatDateTimeInBusinessTz(booking.scheduledStartIso, locale)}
                  />
                  <TechRow
                    label={copy(locale, "Fin (fuseau Toronto)", "End (Toronto time)")}
                    value={formatDateTimeInBusinessTz(booking.scheduledEndIso, locale)}
                  />
                  <TechRow
                    label={copy(locale, "Début (UTC, système)", "Start (UTC, system)")}
                    value={booking.scheduledStartIso}
                  />
                  <TechRow
                    label={copy(locale, "Fin (UTC, système)", "End (UTC, system)")}
                    value={booking.scheduledEndIso}
                  />
                  <TechRow
                    label={copy(locale, "Technicien (ID compte)", "Technician account ID")}
                    value={booking.assignedStaffUserId}
                  />
                  <TechRow label={copy(locale, "Propriétaire (userId)", "Owner userId")} value={d.userId} />
                  <TechRow
                    label={copy(locale, "Enregistré le", "Recorded at")}
                    value={formatDateTimeInBusinessTz(d.createdAtIso, locale)}
                  />
                  <TechRow
                    label={copy(locale, "Dernière mise à jour", "Last updated")}
                    value={formatDateTimeInBusinessTz(d.updatedAtIso, locale)}
                  />
                  <TechRow label={copy(locale, "Titre FR (catalogue)", "Catalog title (FR)")} value={d.serviceTitleFr} />
                  <TechRow label={copy(locale, "Titre EN (catalogue)", "Catalog title (EN)")} value={d.serviceTitleEn} />
                  <TechRow
                    label={copy(locale, "Libellé d’adresse (si utilisé)", "Address label (if any)")}
                    value={d.addressLabel}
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
