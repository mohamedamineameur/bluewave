"use client";

import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";

import type { AppLocale } from "@/i18n/routing";
import { Button } from "@/ui/components/Button";

import { BookingDetailDialog } from "./BookingDetailDialog";
import {
  BOOKING_STATUS_OPTIONS,
  filterBookings,
  type BookingRow,
  type BookingStatus,
  type BookingsFilterCriteria,
  uniqueServiceOptions,
} from "./bookingsFilter";

type BookingsActionsProps = {
  bookings: BookingRow[];
  staff: Array<{ id: string; fullName: string }>;
  canTriggerNotifications?: boolean;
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

function countSheetCriteria(c: BookingsFilterCriteria): number {
  let n = 0;
  if (c.status !== "all") n += 1;
  if (c.technician !== "all") n += 1;
  if (c.serviceOfferingId !== "all") n += 1;
  if (c.dateFrom) n += 1;
  if (c.dateTo) n += 1;
  return n;
}

function BookingsAdvancedFilters({
  locale,
  criteria,
  setCriteria,
  staff,
  serviceFilterOptions,
  labelClass,
  selectClass,
  filterInputClass,
  gridClassName,
}: {
  locale: AppLocale;
  criteria: BookingsFilterCriteria;
  setCriteria: Dispatch<SetStateAction<BookingsFilterCriteria>>;
  staff: BookingsActionsProps["staff"];
  serviceFilterOptions: ReturnType<typeof uniqueServiceOptions>;
  labelClass: string;
  selectClass: string;
  filterInputClass: string;
  gridClassName: string;
}) {
  return (
    <div className={gridClassName}>
      <div>
        <label className={labelClass}>{copy(locale, "Étape", "Stage")}</label>
        <select
          value={criteria.status}
          onChange={(e) =>
            setCriteria((prev) => ({ ...prev, status: e.target.value as BookingsFilterCriteria["status"] }))
          }
          className={`mt-1 ${selectClass}`}
        >
          <option value="all">{copy(locale, "Toutes", "All")}</option>
          {BOOKING_STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {statusLabel(locale, status)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={labelClass}>{copy(locale, "Technicien", "Technician")}</label>
        <select
          value={criteria.technician}
          onChange={(e) =>
            setCriteria((prev) => ({
              ...prev,
              technician: e.target.value as BookingsFilterCriteria["technician"],
            }))
          }
          className={`mt-1 ${selectClass}`}
        >
          <option value="all">{copy(locale, "Tous", "All")}</option>
          <option value="unassigned">{copy(locale, "Non assigné", "Unassigned")}</option>
          {staff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.fullName}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={labelClass}>{copy(locale, "Prestation", "Service")}</label>
        <select
          value={criteria.serviceOfferingId}
          onChange={(e) => setCriteria((prev) => ({ ...prev, serviceOfferingId: e.target.value }))}
          className={`mt-1 ${selectClass}`}
        >
          <option value="all">{copy(locale, "Toutes", "All")}</option>
          {serviceFilterOptions.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.title}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={labelClass}>{copy(locale, "Date à partir du", "From date")}</label>
        <input
          type="date"
          value={criteria.dateFrom ?? ""}
          onChange={(e) =>
            setCriteria((prev) => ({ ...prev, dateFrom: e.target.value ? e.target.value : null }))
          }
          className={`mt-1 ${filterInputClass}`}
        />
      </div>
      <div>
        <label className={labelClass}>{copy(locale, "Date jusqu’au", "To date")}</label>
        <input
          type="date"
          value={criteria.dateTo ?? ""}
          onChange={(e) =>
            setCriteria((prev) => ({ ...prev, dateTo: e.target.value ? e.target.value : null }))
          }
          className={`mt-1 ${filterInputClass}`}
        />
      </div>
      <div className="flex items-end">
        <Button
          type="button"
          variant="secondary"
          className="min-h-11 w-full"
          onClick={() =>
            setCriteria({
              searchRaw: "",
              status: "all",
              technician: "all",
              serviceOfferingId: "all",
              dateFrom: null,
              dateTo: null,
            })
          }
        >
          {copy(locale, "Réinitialiser", "Reset")}
        </Button>
      </div>
    </div>
  );
}

export function BookingsActions({
  bookings,
  staff,
  canTriggerNotifications = false,
}: Readonly<BookingsActionsProps>) {
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const [statusByBooking, setStatusByBooking] = useState<Record<string, BookingStatus>>(
    () => Object.fromEntries(bookings.map((booking) => [booking.id, booking.status])) as Record<
      string,
      BookingStatus
    >,
  );
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [staffOverrides, setStaffOverrides] = useState<Record<string, string>>({});
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [detailBooking, setDetailBooking] = useState<BookingRow | null>(null);
  const [criteria, setCriteria] = useState<BookingsFilterCriteria>(() => ({
    searchRaw: "",
    status: "all",
    technician: "all",
    serviceOfferingId: "all",
    dateFrom: null,
    dateTo: null,
  }));

  const filteredBookings = useMemo(
    () => filterBookings(bookings, criteria, locale, staffOverrides),
    [bookings, criteria, locale, staffOverrides],
  );

  const serviceFilterOptions = useMemo(() => uniqueServiceOptions(bookings, locale), [bookings, locale]);

  const sheetFilterCount = useMemo(() => countSheetCriteria(criteria), [criteria]);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileFiltersOpen]);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileFiltersOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileFiltersOpen]);

  function resolveStaffUserId(bookingId: string, serverAssigned: string | null): string {
    const override = staffOverrides[bookingId];
    if (override !== undefined) return override;
    return serverAssigned ?? "";
  }

  const emptyMessage = useMemo(
    () =>
      copy(
        locale,
        "Aucun rendez-vous pour le moment. Les nouvelles réservations apparaîtront ici.",
        "No appointments yet. New bookings will appear here.",
      ),
    [locale],
  );

  const noMatchMessage = useMemo(
    () =>
      copy(
        locale,
        "Aucun rendez-vous ne correspond à ces critères.",
        "No appointments match these criteria.",
      ),
    [locale],
  );

  const dismissOverlayLabel = useMemo(
    () => copy(locale, "Fermer les filtres", "Close filters"),
    [locale],
  );

  const resultSummary = useMemo(() => {
    const shown = filteredBookings.length;
    const total = bookings.length;
    if (locale === "fr") {
      const affiché = shown === 1 ? "affiché" : "affichés";
      return `${shown} rendez-vous ${affiché} sur ${total}`;
    }
    return `${shown} of ${total} appointment${total === 1 ? "" : "s"} shown`;
  }, [locale, filteredBookings.length, bookings.length]);

  async function updateStatus(bookingId: string) {
    const status = statusByBooking[bookingId];
    if (!status) return;

    setError(null);
    setBusyKey(`status:${bookingId}`);

    const response = await fetch(`/api/admin/bookings/${bookingId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });

    setBusyKey(null);

    if (!response.ok) {
      setError(
        copy(
          locale,
          "Le statut n’a pas pu être enregistré. Réessayez ou vérifiez votre connexion.",
          "The status could not be saved. Try again or check your connection.",
        ),
      );
      return;
    }

    router.refresh();
  }

  async function runNotifications() {
    setError(null);
    setBusyKey("notifications");

    const response = await fetch(`/api/admin/notifications/run`, {
      method: "POST",
    });

    setBusyKey(null);

    if (!response.ok) {
      setError(
        copy(
          locale,
          "Les notifications n’ont pas pu être envoyées pour le moment.",
          "Notifications could not be processed right now.",
        ),
      );
      return;
    }
  }

  async function assignStaff(bookingId: string, serverAssigned: string | null) {
    const staffUserId = resolveStaffUserId(bookingId, serverAssigned);
    if (!staffUserId) return;
    setError(null);
    setBusyKey(`staff:${bookingId}`);
    const response = await fetch(`/api/admin/assignments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, staffUserId }),
    });
    setBusyKey(null);
    if (!response.ok) {
      let detail: string | null = null;
      try {
        const body = (await response.json()) as { error?: string };
        if (body.error === "not_staff") {
          detail = copy(
            locale,
            "Seuls les comptes avec le rôle « technicien » peuvent être assignés.",
            "Only accounts with the field-staff role can be assigned.",
          );
        }
        if (body.error === "booking_not_found") {
          detail = copy(locale, "Ce rendez-vous n’existe plus ou est introuvable.", "This appointment no longer exists.");
        }
      } catch {
        /* ignore malformed error body */
      }
      setError(
        detail ??
          copy(
            locale,
            "L’assignation n’a pas fonctionné. Réessayez.",
            "Assignment failed. Please try again.",
          ),
      );
      return;
    }
    setStaffOverrides((previous) => {
      const next = { ...previous };
      delete next[bookingId];
      return next;
    });
    router.refresh();
  }

  const selectClass =
    "h-11 w-full max-w-full rounded-lg border border-foreground/15 bg-background px-3 text-sm sm:max-w-[18rem]";
  const selectClassSheet =
    "h-11 w-full rounded-lg border border-foreground/15 bg-background px-3 text-sm";
  const labelClass = "text-xs font-medium uppercase tracking-wide text-foreground/60";
  const filterInputClass =
    "h-11 w-full rounded-lg border border-foreground/15 bg-background px-3 text-sm";

  return (
    <div className="mt-6 space-y-4 sm:mt-8">
      {canTriggerNotifications ? (
        <div className="flex flex-col gap-4 rounded-2xl border border-foreground/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-foreground">
              {copy(locale, "Notifications aux clients", "Client notifications")}
            </h2>
            <p className="mt-1 max-w-xl text-sm text-foreground/80">
              {copy(
                locale,
                "Envoie les courriels et messages prévus (confirmations, rappels). À utiliser si un envoi automatique est en retard.",
                "Sends pending emails and text messages (confirmations, reminders). Use this if automated delivery is behind.",
              )}
            </p>
          </div>
          <Button
            size="sm"
            onClick={runNotifications}
            disabled={busyKey === "notifications"}
            className="min-h-11 w-full shrink-0 sm:w-auto"
          >
            {busyKey === "notifications"
              ? copy(locale, "Envoi en cours…", "Sending…")
              : copy(locale, "Envoyer les notifications en attente", "Send pending notifications")}
          </Button>
        </div>
      ) : null}

      {error ? (
        <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</p>
      ) : null}

      {bookings.length === 0 ? (
        <p className="rounded-2xl bg-foreground/5 px-4 py-8 text-center text-sm text-foreground/80">{emptyMessage}</p>
      ) : (
        <>
          <div className="space-y-2 lg:hidden">
            <div className="rounded-2xl border border-foreground/10 p-3">
              <div className="flex flex-nowrap gap-2">
                <input
                  type="search"
                  value={criteria.searchRaw}
                  onChange={(e) => setCriteria((c) => ({ ...c, searchRaw: e.target.value }))}
                  placeholder={copy(
                    locale,
                    "Référence, client, prestation…",
                    "Reference, customer, service…",
                  )}
                  className={`min-w-0 flex-1 ${filterInputClass}`}
                  aria-label={copy(locale, "Recherche dans les rendez-vous", "Search appointments")}
                />
                <Button
                  type="button"
                  variant="secondary"
                  className="h-11 shrink-0 whitespace-nowrap px-3 sm:px-4"
                  onClick={() => setMobileFiltersOpen(true)}
                  aria-expanded={mobileFiltersOpen}
                  aria-controls="bookings-filters-sheet"
                >
                  <span>{copy(locale, "Filtres", "Filters")}</span>
                  {sheetFilterCount > 0 ? (
                    <span className="ml-2 inline-flex min-h-[1.25rem] min-w-[1.25rem] items-center justify-center rounded-full bg-foreground/15 px-1.5 text-xs font-semibold tabular-nums text-foreground">
                      {sheetFilterCount}
                    </span>
                  ) : null}
                </Button>
              </div>
            </div>
            <p className="px-1 text-sm text-foreground/75">{resultSummary}</p>
            {mobileFiltersOpen ? (
              <div
                className="fixed inset-0 z-50 flex flex-col justify-end lg:hidden"
                role="presentation"
              >
                <button
                  type="button"
                  className="absolute inset-0 border-0 bg-black/40 p-0"
                  aria-label={dismissOverlayLabel}
                  onClick={() => setMobileFiltersOpen(false)}
                />
                <div
                  id="bookings-filters-sheet"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="bookings-filters-sheet-title"
                  className="relative z-10 flex max-h-[min(85vh,100dvh)] flex-col rounded-t-2xl border-t border-foreground/10 bg-background shadow-lg"
                >
                  <div className="flex shrink-0 items-center justify-between gap-3 border-b border-foreground/10 px-4 py-3">
                    <h2 id="bookings-filters-sheet-title" className="text-sm font-semibold text-foreground">
                      {copy(locale, "Filtres", "Filters")}
                    </h2>
                    <Button type="button" variant="secondary" size="sm" onClick={() => setMobileFiltersOpen(false)}>
                      {copy(locale, "Fermer", "Close")}
                    </Button>
                  </div>
                  <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-6 pt-4">
                    <BookingsAdvancedFilters
                      locale={locale}
                      criteria={criteria}
                      setCriteria={setCriteria}
                      staff={staff}
                      serviceFilterOptions={serviceFilterOptions}
                      labelClass={labelClass}
                      selectClass={selectClassSheet}
                      filterInputClass={filterInputClass}
                      gridClassName="grid grid-cols-1 gap-3"
                    />
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <div className="hidden space-y-3 rounded-2xl border border-foreground/10 p-4 lg:block">
            <div>
              <label className={labelClass}>{copy(locale, "Recherche", "Search")}</label>
              <input
                type="search"
                value={criteria.searchRaw}
                onChange={(e) => setCriteria((c) => ({ ...c, searchRaw: e.target.value }))}
                placeholder={copy(
                  locale,
                  "Référence, client, prestation, lieu…",
                  "Reference, customer, service, location…",
                )}
                className={`mt-1 ${filterInputClass}`}
                aria-label={copy(locale, "Recherche dans les rendez-vous", "Search appointments")}
              />
            </div>
            <BookingsAdvancedFilters
              locale={locale}
              criteria={criteria}
              setCriteria={setCriteria}
              staff={staff}
              serviceFilterOptions={serviceFilterOptions}
              labelClass={labelClass}
              selectClass={selectClass}
              filterInputClass={filterInputClass}
              gridClassName="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
            />
          </div>

          {bookings.length > 0 && filteredBookings.length === 0 ? (
            <p className="rounded-2xl bg-foreground/5 px-4 py-8 text-center text-sm text-foreground/80">
              {noMatchMessage}
            </p>
          ) : null}

          <div className="space-y-3 lg:hidden">
            {filteredBookings.map((booking, index) => (
              <div
                key={booking.id}
                className={
                  index % 2 === 0
                    ? "rounded-2xl border border-foreground/10 bg-surface p-4 shadow-sm dark:border-foreground/15 dark:bg-foreground/16"
                    : "rounded-2xl border border-foreground/10 bg-background p-4 shadow-sm dark:border-foreground/15 dark:bg-foreground/[0.06]"
                }
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    className="text-left font-mono text-sm font-semibold tracking-wide text-foreground underline decoration-foreground/25 underline-offset-2 hover:decoration-foreground/60"
                    onClick={() => setDetailBooking(booking)}
                    aria-label={copy(
                      locale,
                      `Afficher tous les détails du rendez-vous ${booking.publicRef}`,
                      `Show all details for appointment ${booking.publicRef}`,
                    )}
                  >
                    {booking.publicRef}
                  </button>
                </div>
                <p className="mt-2 text-sm font-medium text-foreground">{booking.serviceTitle}</p>
                <p className="mt-1 text-sm text-foreground/90">
                  {booking.clientName}
                  {booking.clientEmail ? (
                    <span className="block text-xs text-foreground/65">{booking.clientEmail}</span>
                  ) : null}
                </p>
                {booking.locationSummary ? (
                  <p className="mt-1 text-sm text-foreground/80">
                    {copy(locale, "Lieu", "Location")} : {booking.locationSummary}
                  </p>
                ) : null}
                {booking.notesClientPreview ? (
                  <p className="mt-1 text-xs text-foreground/70">
                    {copy(locale, "Note client", "Customer note")} : {booking.notesClientPreview}
                  </p>
                ) : null}
                <p className="mt-2 text-sm leading-relaxed text-foreground/90">
                  {formatSlot(booking.scheduledStartIso, booking.scheduledEndIso, locale)}
                </p>
                <div className="mt-4 space-y-3">
                  <div>
                    <p className={labelClass}>{copy(locale, "Étape", "Stage")}</p>
                    <select
                      value={statusByBooking[booking.id]}
                      onChange={(event) =>
                        setStatusByBooking((previous) => ({
                          ...previous,
                          [booking.id]: event.target.value as BookingStatus,
                        }))
                      }
                      className={`mt-1 ${selectClass}`}
                      aria-label={copy(locale, "Choisir l’étape du rendez-vous", "Choose appointment stage")}
                    >
                      {BOOKING_STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>
                          {statusLabel(locale, status)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <p className={labelClass}>{copy(locale, "Technicien", "Technician")}</p>
                    <select
                      value={resolveStaffUserId(booking.id, booking.assignedStaffUserId)}
                      onChange={(event) =>
                        setStaffOverrides((previous) => ({ ...previous, [booking.id]: event.target.value }))
                      }
                      className={`mt-1 ${selectClass}`}
                      aria-label={copy(locale, "Choisir le technicien", "Choose technician")}
                    >
                      <option value="">
                        {copy(locale, "— Choisir une personne —", "— Select someone —")}
                      </option>
                      {staff.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <Button
                    variant="secondary"
                    type="button"
                    className="min-h-11 w-full sm:flex-1"
                    onClick={() => assignStaff(booking.id, booking.assignedStaffUserId)}
                    disabled={
                      busyKey === `staff:${booking.id}` ||
                      !resolveStaffUserId(booking.id, booking.assignedStaffUserId)
                    }
                  >
                    {busyKey === `staff:${booking.id}`
                      ? copy(locale, "Patience…", "Please wait…")
                      : copy(locale, "Attribuer le technicien", "Assign technician")}
                  </Button>
                  <Button
                    type="button"
                    className="min-h-11 w-full sm:flex-1"
                    onClick={() => updateStatus(booking.id)}
                    disabled={busyKey === `status:${booking.id}`}
                  >
                    {busyKey === `status:${booking.id}`
                      ? copy(locale, "Enregistrement…", "Saving…")
                      : copy(locale, "Appliquer cette étape", "Apply this stage")}
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden overflow-x-auto rounded-2xl ring-1 ring-foreground/10 lg:block">
            <table className="w-full min-w-[1520px] xl:min-w-[1680px] text-sm">
              <thead className="bg-foreground/5 text-left">
                <tr>
                  <th className="px-4 py-3 font-medium text-foreground">
                    {copy(locale, "Référence", "Reference")}
                  </th>
                  <th className="px-4 py-3 font-medium text-foreground">
                    {copy(locale, "Prestation", "Service")}
                  </th>
                  <th className="px-4 py-3 font-medium text-foreground">
                    {copy(locale, "Client", "Customer")}
                  </th>
                  <th className="px-4 py-3 font-medium text-foreground">
                    {copy(locale, "Lieu", "Location")}
                  </th>
                  <th className="px-4 py-3 font-medium text-foreground">
                    {copy(locale, "Étape du rendez-vous", "Appointment stage")}
                  </th>
                  <th className="px-4 py-3 font-medium text-foreground">
                    {copy(locale, "Date et heure", "Date and time")}
                  </th>
                  <th className="px-4 py-3 font-medium text-foreground">
                    {copy(locale, "Technicien", "Technician")}
                  </th>
                  <th className="px-4 py-3 font-medium text-foreground">
                    {copy(locale, "Enregistrer l’étape", "Save stage")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((booking, index) => (
                  <tr
                    key={booking.id}
                    className={
                      index % 2 === 0
                        ? "border-t border-foreground/10 bg-foreground/10"
                        : "border-t border-foreground/10 bg-foreground/[0.04]"
                    }
                  >
                    <td className="max-w-[9.5rem] px-4 py-3 align-top">
                      <button
                        type="button"
                        className="block max-w-full text-left font-mono text-xs font-medium tracking-wide text-foreground underline decoration-foreground/25 underline-offset-2 hover:decoration-foreground/60"
                        onClick={() => setDetailBooking(booking)}
                        aria-label={copy(
                          locale,
                          `Afficher tous les détails du rendez-vous ${booking.publicRef}`,
                          `Show all details for appointment ${booking.publicRef}`,
                        )}
                      >
                        {booking.publicRef}
                      </button>
                      {booking.notesClientPreview ? (
                        <p className="mt-1 text-xs text-foreground/65 line-clamp-2" title={booking.notesClientPreview}>
                          {booking.notesClientPreview}
                        </p>
                      ) : null}
                    </td>
                    <td className="max-w-[18rem] xl:max-w-[22rem] px-4 py-3 align-top text-foreground/90">
                      {booking.serviceTitle}
                    </td>
                    <td className="max-w-[16rem] xl:max-w-[20rem] px-4 py-3 align-top">
                      <div className="text-foreground/90">{booking.clientName}</div>
                      {booking.clientEmail ? (
                        <div className="text-xs text-foreground/65">{booking.clientEmail}</div>
                      ) : null}
                    </td>
                    <td className="max-w-[14rem] xl:max-w-[18rem] px-4 py-3 align-top text-foreground/85">
                      {booking.locationSummary}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <select
                        value={statusByBooking[booking.id]}
                        onChange={(event) =>
                          setStatusByBooking((previous) => ({
                            ...previous,
                            [booking.id]: event.target.value as BookingStatus,
                          }))
                        }
                        className="h-10 max-w-[18rem] rounded-lg border border-foreground/15 bg-background px-2 text-sm"
                        aria-label={copy(locale, "Choisir l’étape du rendez-vous", "Choose appointment stage")}
                      >
                        {BOOKING_STATUS_OPTIONS.map((status) => (
                          <option key={status} value={status}>
                            {statusLabel(locale, status)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="min-w-[16rem] xl:min-w-[18rem] px-4 py-3 align-top text-foreground/90">
                      {formatSlot(booking.scheduledStartIso, booking.scheduledEndIso, locale)}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
                        <select
                          value={resolveStaffUserId(booking.id, booking.assignedStaffUserId)}
                          onChange={(event) =>
                            setStaffOverrides((previous) => ({ ...previous, [booking.id]: event.target.value }))
                          }
                          className="h-10 max-w-[18rem] rounded-lg border border-foreground/15 bg-background px-2 text-sm"
                          aria-label={copy(locale, "Choisir le technicien", "Choose technician")}
                        >
                          <option value="">
                            {copy(locale, "— Choisir une personne —", "— Select someone —")}
                          </option>
                          {staff.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.fullName}
                            </option>
                          ))}
                        </select>
                        <Button
                          size="sm"
                          variant="secondary"
                          type="button"
                          onClick={() => assignStaff(booking.id, booking.assignedStaffUserId)}
                          disabled={
                            busyKey === `staff:${booking.id}` ||
                            !resolveStaffUserId(booking.id, booking.assignedStaffUserId)
                          }
                        >
                          {busyKey === `staff:${booking.id}`
                            ? copy(locale, "Patience…", "Please wait…")
                            : copy(locale, "Attribuer", "Assign")}
                        </Button>
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <Button
                        size="sm"
                        type="button"
                        onClick={() => updateStatus(booking.id)}
                        disabled={busyKey === `status:${booking.id}`}
                      >
                        {busyKey === `status:${booking.id}`
                          ? copy(locale, "Enregistrement…", "Saving…")
                          : copy(locale, "Appliquer cette étape", "Apply this stage")}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <BookingDetailDialog
        booking={detailBooking}
        open={detailBooking !== null}
        onClose={() => setDetailBooking(null)}
        locale={locale}
        statusLabel={(status) => statusLabel(locale, status)}
        formatSlot={(startIso, endIso) => formatSlot(startIso, endIso, locale)}
      />
    </div>
  );
}
