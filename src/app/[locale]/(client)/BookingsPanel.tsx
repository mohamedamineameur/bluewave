"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { useEffect, useMemo, useState } from "react";

import type { AppLocale } from "@/i18n/routing";
import { localizedPath } from "@/i18n/paths";
import { Button } from "@/ui/components/Button";
import { cn } from "@/ui/cn";

type BookingItem = {
  id: string;
  publicRef: string;
  scheduledStart: string;
  scheduledEnd: string;
  status: string;
};

type State =
  | { status: "loading" }
  | { status: "ready"; items: BookingItem[] }
  | { status: "error" };

function label(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
}

export function BookingsPanel() {
  const locale = useLocale() as AppLocale;
  const [state, setState] = useState<State>({ status: "loading" });
  const [now] = useState<number>(() => Date.now());

  useEffect(() => {
    fetch("/api/bookings")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!json?.items) {
          setState({ status: "error" });
          return;
        }
        setState({ status: "ready", items: json.items });
      })
      .catch(() => setState({ status: "error" }));
  }, []);

  const { upcoming, history } = useMemo(() => {
    if (state.status !== "ready") return { upcoming: [], history: [] };
    const upcoming = state.items
      .filter((b) => new Date(b.scheduledStart).getTime() >= now && b.status !== "cancelled")
      .slice(0, 5);
    const history = state.items
      .filter((b) => new Date(b.scheduledStart).getTime() < now || b.status === "completed")
      .slice(0, 10);
    return { upcoming, history };
  }, [state, now]);

  return (
    <div className="mt-10 grid gap-8">
      <div>
        <div className="flex items-end justify-between">
          <h2 className="text-lg font-semibold tracking-tight">
            {label(locale, "Prochains rendez-vous", "Upcoming appointments")}
          </h2>
          <Link
            href={`/${locale}${localizedPath(locale, "book")}`}
            className="text-sm font-medium text-foreground/70 hover:text-foreground"
          >
            {label(locale, "Réserver", "Book")}
          </Link>
        </div>

        <div className="mt-4 grid gap-3">
          {state.status === "loading" ? (
            <div className="rounded-2xl bg-surface p-6 ring-1 ring-foreground/10">
              <div className="h-4 w-40 animate-pulse rounded bg-foreground/10" />
              <div className="mt-3 h-4 w-56 animate-pulse rounded bg-foreground/10" />
            </div>
          ) : null}

          {state.status === "error" ? (
            <div className="rounded-2xl bg-surface p-6 text-sm text-foreground/70 ring-1 ring-foreground/10">
              {label(locale, "Impossible de charger tes rendez-vous.", "Unable to load your bookings.")}
            </div>
          ) : null}

          {state.status === "ready" && upcoming.length === 0 ? (
            <div className="rounded-2xl bg-surface p-6 text-sm text-foreground/70 ring-1 ring-foreground/10">
              {label(locale, "Aucun rendez-vous à venir.", "No upcoming appointments.")}
            </div>
          ) : null}

          {state.status === "ready"
            ? upcoming.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-col gap-3 rounded-2xl bg-background p-6 ring-1 ring-foreground/10 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="text-sm font-medium text-foreground/70">{b.publicRef}</div>
                    <div className="mt-1 font-semibold tracking-tight">
                      {new Date(b.scheduledStart).toLocaleString()}
                    </div>
                    <div className="mt-1 text-sm text-foreground/70">{b.status}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link href={`/${locale}${localizedPath(locale, "book")}`}>
                      <Button variant="secondary" size="sm">
                        {label(locale, "Rebook", "Rebook")}
                      </Button>
                    </Link>
                    <button
                      type="button"
                      className={cn(
                        "h-10 rounded-full px-4 text-sm font-medium ring-1 ring-foreground/12",
                        "hover:bg-foreground/5",
                      )}
                      onClick={async () => {
                        const res = await fetch("/api/stripe/checkout", {
                          method: "POST",
                          headers: { "content-type": "application/json" },
                          body: JSON.stringify({ bookingId: b.id }),
                        }).catch(() => null);
                        const json = (await res?.json().catch(() => null)) as null | { checkoutUrl?: string };
                        if (json?.checkoutUrl) {
                          window.location.href = json.checkoutUrl;
                        }
                      }}
                    >
                      {label(locale, "Payer", "Pay")}
                    </button>
                  </div>
                </div>
              ))
            : null}
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold tracking-tight">
          {label(locale, "Historique", "History")}
        </h2>
        <div className="mt-4 grid gap-3">
          {state.status === "ready" && history.length === 0 ? (
            <div className="rounded-2xl bg-surface p-6 text-sm text-foreground/70 ring-1 ring-foreground/10">
              {label(locale, "Aucun historique pour l’instant.", "No history yet.")}
            </div>
          ) : null}
          {state.status === "ready"
            ? history.map((b) => (
                <div key={b.id} className="rounded-2xl bg-background p-6 ring-1 ring-foreground/10">
                  <div className="text-sm font-medium text-foreground/70">{b.publicRef}</div>
                  <div className="mt-1 font-semibold tracking-tight">
                    {new Date(b.scheduledStart).toLocaleString()}
                  </div>
                  <div className="mt-1 text-sm text-foreground/70">{b.status}</div>
                </div>
              ))
            : null}
        </div>
      </div>
    </div>
  );
}

