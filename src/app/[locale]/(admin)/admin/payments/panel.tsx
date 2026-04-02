"use client";

import { useLocale } from "next-intl";
import { useEffect, useState } from "react";

import type { AppLocale } from "@/i18n/routing";
import { Button } from "@/ui/components/Button";

type PaymentItem = {
  id: string;
  bookingId: string;
  provider: string;
  providerId: string;
  amountCents: number;
  currency: string;
  status: string;
  createdAt: string;
};

function copy(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
}

function formatMoney(cents: number, currency: string, locale: AppLocale): string {
  return new Intl.NumberFormat(locale === "fr" ? "fr-CA" : "en-CA", {
    style: "currency",
    currency: currency || "CAD",
  }).format(cents / 100);
}

function formatDate(iso: string, locale: AppLocale): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-CA" : "en-CA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

function paymentStatusLabel(locale: AppLocale, status: string): string {
  const s = status.toLowerCase();
  if (s === "paid") return copy(locale, "Payé", "Paid");
  if (s === "refunded") return copy(locale, "Remboursé", "Refunded");
  if (s === "pending") return copy(locale, "En attente", "Pending");
  return status;
}

export function PaymentsAdminPanel() {
  const locale = useLocale() as AppLocale;
  const [items, setItems] = useState<PaymentItem[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const response = await fetch("/api/admin/payments");
    const json = await response.json().catch(() => null);
    setItems(json?.items ?? []);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/payments")
      .then((response) => (response.ok ? response.json() : null))
      .then((json) => {
        if (!active) return;
        setItems(json?.items ?? []);
      })
      .catch(() => {
        if (!active) return;
        setError(copy(locale, "Impossible de charger les paiements.", "Unable to load payments."));
      });
    return () => {
      active = false;
    };
  }, [locale]);

  async function markRefunded(id: string) {
    setBusyId(id);
    setError(null);
    const response = await fetch(`/api/admin/payments/${id}/refund`, { method: "POST" });
    setBusyId(null);
    if (!response.ok) {
      setError(copy(locale, "L’action de remboursement a échoué.", "Refund action failed."));
      return;
    }
    await load();
  }

  const labelClass = "text-xs font-medium uppercase tracking-wide text-foreground/60";

  return (
    <div className="mt-6 space-y-4 sm:mt-8">
      {error ? (
        <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</p>
      ) : null}

      {items.length === 0 ? (
        <p className="rounded-2xl bg-foreground/5 px-4 py-8 text-center text-sm text-foreground/80">
          {copy(locale, "Aucun paiement enregistré.", "No payments recorded.")}
        </p>
      ) : (
        <>
          <div className="space-y-3 lg:hidden">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-foreground/10 bg-background p-4 shadow-sm"
              >
                <p className="text-lg font-semibold tabular-nums text-foreground">
                  {formatMoney(item.amountCents, item.currency, locale)}
                </p>
                <p className={`mt-2 ${labelClass}`}>{copy(locale, "Date", "Date")}</p>
                <p className="text-sm text-foreground/90">{formatDate(item.createdAt, locale)}</p>
                <p className={`mt-3 ${labelClass}`}>{copy(locale, "Statut", "Status")}</p>
                <p className="text-sm font-medium">{paymentStatusLabel(locale, item.status)}</p>
                <p className={`mt-3 ${labelClass}`}>{copy(locale, "Réservation (ID)", "Booking (ID)")}</p>
                <p className="break-all font-mono text-xs text-foreground/80">{item.bookingId}</p>
                <p className={`mt-3 ${labelClass}`}>{copy(locale, "Réf. fournisseur", "Provider ref.")}</p>
                <p className="break-all text-xs text-foreground/75">{item.providerId}</p>
                <div className="mt-4">
                  {item.status !== "refunded" ? (
                    <Button
                      variant="secondary"
                      className="min-h-11 w-full"
                      onClick={() => markRefunded(item.id)}
                      disabled={busyId === item.id}
                    >
                      {busyId === item.id
                        ? copy(locale, "Traitement…", "Processing…")
                        : copy(locale, "Marquer comme remboursé", "Mark as refunded")}
                    </Button>
                  ) : (
                    <span className="text-sm text-foreground/65">
                      {copy(locale, "Déjà remboursé", "Already refunded")}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden overflow-x-auto rounded-2xl ring-1 ring-foreground/10 lg:block">
            <table className="w-full min-w-[800px] text-sm">
              <thead className="bg-foreground/5 text-left text-foreground/75">
                <tr>
                  <th className="px-4 py-3 font-medium">{copy(locale, "Date", "Date")}</th>
                  <th className="px-4 py-3 font-medium">{copy(locale, "Réservation", "Booking")}</th>
                  <th className="px-4 py-3 font-medium">{copy(locale, "Montant", "Amount")}</th>
                  <th className="px-4 py-3 font-medium">{copy(locale, "Statut", "Status")}</th>
                  <th className="px-4 py-3 font-medium">{copy(locale, "Réf. fournisseur", "Provider ref.")}</th>
                  <th className="px-4 py-3 font-medium">{copy(locale, "Action", "Action")}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-t border-foreground/10">
                    <td className="px-4 py-3">{formatDate(item.createdAt, locale)}</td>
                    <td className="max-w-[10rem] truncate px-4 py-3 font-mono text-xs">{item.bookingId}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatMoney(item.amountCents, item.currency, locale)}
                    </td>
                    <td className="px-4 py-3">{paymentStatusLabel(locale, item.status)}</td>
                    <td className="max-w-[12rem] truncate px-4 py-3 text-xs">{item.providerId}</td>
                    <td className="px-4 py-3">
                      {item.status !== "refunded" ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => markRefunded(item.id)}
                          disabled={busyId === item.id}
                        >
                          {busyId === item.id
                            ? copy(locale, "Traitement…", "Processing…")
                            : copy(locale, "Rembourser", "Mark refunded")}
                        </Button>
                      ) : (
                        <span className="text-xs text-foreground/60">
                          {copy(locale, "Fait", "Done")}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
