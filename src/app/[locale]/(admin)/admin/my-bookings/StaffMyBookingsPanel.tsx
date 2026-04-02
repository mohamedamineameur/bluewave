"use client";

import { useLocale } from "next-intl";

import type { AppLocale } from "@/i18n/routing";

const STATUS_OPTIONS = [
  "requested",
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
  "no_show",
] as const;

type BookingStatus = (typeof STATUS_OPTIONS)[number];

export type StaffBookingRow = {
  bookingId: string;
  publicRef: string;
  status: BookingStatus;
  scheduledStartIso: string;
  scheduledEndIso: string;
};

function copy(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
}

function statusLabel(locale: AppLocale, status: BookingStatus): string {
  const m: Record<BookingStatus, [string, string]> = {
    requested: ["Demande reçue", "Request received"],
    confirmed: ["Confirmé", "Confirmed"],
    in_progress: ["En cours", "In progress"],
    completed: ["Terminé", "Completed"],
    cancelled: ["Annulé", "Cancelled"],
    no_show: ["Absent (pas venu)", "No-show"],
  };
  const [fr, en] = m[status];
  return copy(locale, fr, en);
}

function formatSlot(startIso: string, endIso: string, locale: AppLocale): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return copy(locale, "Date invalide", "Invalid date");
  }
  const region = locale === "fr" ? "fr-CA" : "en-CA";
  const datePart = new Intl.DateTimeFormat(region, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const timePart = new Intl.DateTimeFormat(region, { hour: "numeric", minute: "2-digit" });
  const sameCalendarDay =
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth() &&
    start.getDate() === end.getDate();
  if (sameCalendarDay) {
    return copy(
      locale,
      `${datePart.format(start)}, de ${timePart.format(start)} à ${timePart.format(end)}`,
      `${datePart.format(start)}, ${timePart.format(start)} – ${timePart.format(end)}`,
    );
  }
  return copy(
    locale,
    `Du ${datePart.format(start)} ${timePart.format(start)} au ${datePart.format(end)} ${timePart.format(end)}`,
    `${datePart.format(start)} ${timePart.format(start)} → ${datePart.format(end)} ${timePart.format(end)}`,
  );
}

type StaffMyBookingsPanelProps = {
  items: StaffBookingRow[];
  isAdmin: boolean;
};

export function StaffMyBookingsPanel({ items, isAdmin }: Readonly<StaffMyBookingsPanelProps>) {
  const locale = useLocale() as AppLocale;

  if (isAdmin) {
    return (
      <p className="mt-6 rounded-2xl bg-foreground/5 px-4 py-6 text-sm leading-relaxed text-foreground/80">
        {copy(
          locale,
          "En tant qu’administrateur, utilise la page « Rendez-vous » pour voir et gérer tous les créneaux.",
          "As an admin, use Appointments to view and manage every booking.",
        )}
      </p>
    );
  }

  if (items.length === 0) {
    return (
      <p className="mt-6 rounded-2xl bg-foreground/5 px-4 py-8 text-center text-sm text-foreground/80">
        {copy(
          locale,
          "Aucun rendez-vous ne t’est assigné pour le moment.",
          "You have no assigned appointments yet.",
        )}
      </p>
    );
  }

  return (
    <>
      <div className="mt-6 space-y-3 lg:hidden">
        {items.map((b) => (
          <div key={b.bookingId} className="rounded-2xl border border-foreground/10 bg-background p-4 shadow-sm">
            <p className="font-mono text-sm font-semibold">{b.publicRef}</p>
            <p className="mt-2 text-sm text-foreground/90">{statusLabel(locale, b.status)}</p>
            <p className="mt-2 text-sm leading-relaxed text-foreground/85">
              {formatSlot(b.scheduledStartIso, b.scheduledEndIso, locale)}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-6 hidden overflow-x-auto rounded-2xl ring-1 ring-foreground/10 lg:block">
        <table className="w-full text-sm">
          <thead className="bg-foreground/5 text-left text-foreground/75">
            <tr>
              <th className="px-4 py-3 font-medium">{copy(locale, "Référence", "Reference")}</th>
              <th className="px-4 py-3 font-medium">{copy(locale, "Étape", "Stage")}</th>
              <th className="px-4 py-3 font-medium">{copy(locale, "Créneau", "Time slot")}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((b) => (
              <tr key={b.bookingId} className="border-t border-foreground/10">
                <td className="px-4 py-3 font-mono text-xs font-medium">{b.publicRef}</td>
                <td className="px-4 py-3">{statusLabel(locale, b.status)}</td>
                <td className="px-4 py-3 text-foreground/90">
                  {formatSlot(b.scheduledStartIso, b.scheduledEndIso, locale)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
