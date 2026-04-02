"use client";

import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import type { AppLocale } from "@/i18n/routing";
import { Button } from "@/ui/components/Button";

import { QuoteDetailDialog } from "./QuoteDetailDialog";
import {
  QUOTE_STATUS_KEYS,
  quoteStatusLabel,
  type QuoteItem,
  type QuoteStatus,
} from "./quoteAdminTypes";

type StaffItem = {
  id: string;
  fullName: string;
};

type QuotesActionsProps = {
  quotes: QuoteItem[];
  staff: StaffItem[];
};

function copy(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
}

function formatCreatedAt(iso: string, locale: AppLocale): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  const region = locale === "fr" ? "fr-CA" : "en-CA";
  return new Intl.DateTimeFormat(region, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

export function QuotesActions({ quotes, staff }: Readonly<QuotesActionsProps>) {
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const [detailQuote, setDetailQuote] = useState<QuoteItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formState, setFormState] = useState<
    Record<string, { status: QuoteStatus; assignedStaffUserId: string | null; internalNotes: string | null }>
  >(() =>
    Object.fromEntries(
      quotes.map((quote) => [
        quote.id,
        {
          status: quote.status,
          assignedStaffUserId: quote.assignedStaffUserId,
          internalNotes: quote.internalNotes,
        },
      ]),
    ),
  );

  const emptyMessage = useMemo(
    () =>
      copy(locale, "Aucune soumission pour le moment.", "No quote requests yet."),
    [locale],
  );

  async function saveQuote(id: string) {
    const payload = formState[id];
    if (!payload) return;
    setBusyId(id);
    setError(null);

    const response = await fetch(`/api/admin/quotes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setBusyId(null);
    if (!response.ok) {
      setError(
        copy(
          locale,
          "La soumission n’a pas pu être mise à jour.",
          "The quote request could not be updated.",
        ),
      );
      return;
    }
    router.refresh();
  }

  const fieldLabel = "text-xs font-medium uppercase tracking-wide text-foreground/60";
  const selectClass =
    "h-11 w-full rounded-lg border border-foreground/15 bg-background px-3 text-sm";
  const inputClass =
    "min-h-[4.5rem] w-full rounded-lg border border-foreground/15 bg-background px-3 py-2 text-sm";

  return (
    <div className="mt-6 space-y-4 sm:mt-8">
      {error ? (
        <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</p>
      ) : null}

      {quotes.length === 0 ? (
        <p className="rounded-2xl bg-foreground/5 px-4 py-8 text-center text-sm text-foreground/80">
          {emptyMessage}
        </p>
      ) : (
        <>
          <div className="space-y-3 lg:hidden">
            {quotes.map((quote) => (
              <div
                key={quote.id}
                className="rounded-2xl border border-foreground/10 bg-background p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <button
                    type="button"
                    className="text-left font-mono text-sm font-semibold text-foreground underline decoration-foreground/25 underline-offset-2 hover:decoration-foreground/60"
                    onClick={() => setDetailQuote(quote)}
                    aria-label={copy(
                      locale,
                      `Afficher tous les détails de la soumission ${quote.publicRef}`,
                      `Show all details for quote request ${quote.publicRef}`,
                    )}
                  >
                    {quote.publicRef}
                  </button>
                  <span className="text-xs text-foreground/65">{formatCreatedAt(quote.createdAt, locale)}</span>
                </div>
                <div className="mt-3 text-sm">
                  <p className="font-medium text-foreground">{quote.name}</p>
                  <p className="mt-0.5 text-foreground/80">{quote.email}</p>
                  <p className="mt-1 text-xs text-foreground/65">{quote.categoryLabel}</p>
                </div>
                <div className="mt-4 space-y-3">
                  <div>
                    <p className={fieldLabel}>{copy(locale, "Statut", "Status")}</p>
                    <select
                      value={formState[quote.id]?.status ?? quote.status}
                      onChange={(event) =>
                        setFormState((prev) => ({
                          ...prev,
                          [quote.id]: {
                            ...prev[quote.id]!,
                            status: event.target.value as QuoteStatus,
                          },
                        }))
                      }
                      className={`mt-1 ${selectClass}`}
                    >
                      {QUOTE_STATUS_KEYS.map((status) => (
                        <option key={status} value={status}>
                          {quoteStatusLabel(locale, status)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <p className={fieldLabel}>{copy(locale, "Assignation", "Assigned to")}</p>
                    <select
                      value={formState[quote.id]?.assignedStaffUserId ?? ""}
                      onChange={(event) =>
                        setFormState((prev) => ({
                          ...prev,
                          [quote.id]: {
                            ...prev[quote.id]!,
                            assignedStaffUserId: event.target.value ? event.target.value : null,
                          },
                        }))
                      }
                      className={`mt-1 ${selectClass}`}
                    >
                      <option value="">
                        {copy(locale, "— Personne assignée —", "— Unassigned —")}
                      </option>
                      {staff.map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <p className={fieldLabel}>{copy(locale, "Notes internes", "Internal notes")}</p>
                    <textarea
                      rows={3}
                      value={formState[quote.id]?.internalNotes ?? ""}
                      onChange={(event) =>
                        setFormState((prev) => ({
                          ...prev,
                          [quote.id]: {
                            ...prev[quote.id]!,
                            internalNotes: event.target.value || null,
                          },
                        }))
                      }
                      className={`mt-1 ${inputClass}`}
                    />
                  </div>
                </div>
                <Button
                  type="button"
                  className="mt-4 min-h-11 w-full"
                  onClick={() => saveQuote(quote.id)}
                  disabled={busyId === quote.id}
                >
                  {busyId === quote.id
                    ? copy(locale, "Enregistrement…", "Saving…")
                    : copy(locale, "Enregistrer les changements", "Save changes")}
                </Button>
              </div>
            ))}
          </div>

          <div className="hidden overflow-x-auto rounded-2xl ring-1 ring-foreground/10 lg:block">
            <table className="w-full min-w-[960px] text-sm">
              <thead className="bg-foreground/5 text-left text-foreground/80">
                <tr>
                  <th className="px-4 py-3 font-medium">{copy(locale, "Référence", "Reference")}</th>
                  <th className="px-4 py-3 font-medium">{copy(locale, "Client", "Client")}</th>
                  <th className="px-4 py-3 font-medium">{copy(locale, "Statut", "Status")}</th>
                  <th className="px-4 py-3 font-medium">{copy(locale, "Assignation", "Assignment")}</th>
                  <th className="px-4 py-3 font-medium">{copy(locale, "Notes", "Notes")}</th>
                  <th className="px-4 py-3 font-medium">{copy(locale, "Action", "Action")}</th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((quote) => (
                  <tr key={quote.id} className="border-t border-foreground/10 align-top">
                    <td className="max-w-[9.5rem] px-4 py-3">
                      <button
                        type="button"
                        className="block max-w-full text-left font-mono text-sm font-semibold text-foreground underline decoration-foreground/25 underline-offset-2 hover:decoration-foreground/60"
                        onClick={() => setDetailQuote(quote)}
                        aria-label={copy(
                          locale,
                          `Afficher tous les détails de la soumission ${quote.publicRef}`,
                          `Show all details for quote request ${quote.publicRef}`,
                        )}
                      >
                        {quote.publicRef}
                      </button>
                      <div className="text-xs text-foreground/60">{formatCreatedAt(quote.createdAt, locale)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{quote.name}</div>
                      <div className="text-xs text-foreground/70">{quote.email}</div>
                      <div className="text-xs text-foreground/60">{quote.categoryLabel}</div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={formState[quote.id]?.status ?? quote.status}
                        onChange={(event) =>
                          setFormState((prev) => ({
                            ...prev,
                            [quote.id]: {
                              ...prev[quote.id]!,
                              status: event.target.value as QuoteStatus,
                            },
                          }))
                        }
                        className="h-10 rounded-lg border border-foreground/15 bg-background px-2 text-sm"
                      >
                        {QUOTE_STATUS_KEYS.map((status) => (
                          <option key={status} value={status}>
                            {quoteStatusLabel(locale, status)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={formState[quote.id]?.assignedStaffUserId ?? ""}
                        onChange={(event) =>
                          setFormState((prev) => ({
                            ...prev,
                            [quote.id]: {
                              ...prev[quote.id]!,
                              assignedStaffUserId: event.target.value ? event.target.value : null,
                            },
                          }))
                        }
                        className="h-10 max-w-[12rem] rounded-lg border border-foreground/15 bg-background px-2 text-sm"
                      >
                        <option value="">
                          {copy(locale, "Non assigné", "Unassigned")}
                        </option>
                        {staff.map((user) => (
                          <option key={user.id} value={user.id}>
                            {user.fullName}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <textarea
                        rows={2}
                        value={formState[quote.id]?.internalNotes ?? ""}
                        onChange={(event) =>
                          setFormState((prev) => ({
                            ...prev,
                            [quote.id]: {
                              ...prev[quote.id]!,
                              internalNotes: event.target.value || null,
                            },
                          }))
                        }
                        className="w-full min-w-[12rem] rounded-lg border border-foreground/15 bg-background px-2 py-1 text-sm"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <Button size="sm" onClick={() => saveQuote(quote.id)} disabled={busyId === quote.id}>
                        {busyId === quote.id
                          ? copy(locale, "En cours…", "Saving…")
                          : copy(locale, "Enregistrer", "Save")}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <QuoteDetailDialog
        quote={detailQuote}
        open={detailQuote !== null}
        onClose={() => setDetailQuote(null)}
        locale={locale}
      />
    </div>
  );
}
