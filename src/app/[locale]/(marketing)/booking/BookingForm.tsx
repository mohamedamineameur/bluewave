"use client";

import { useLocale } from "next-intl";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { localizedPath } from "@/i18n/paths";
import type { AppLocale } from "@/i18n/routing";
import { Button } from "@/ui/components/Button";
import { cn } from "@/ui/cn";

type Offering = {
  id: string;
  slug: string;
  title: string;
  durationMin: number;
  priceCents: number;
};

type FormState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success"; publicRef: string }
  | { status: "error"; message: string };

function label(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
}

export function BookingForm() {
  const locale = useLocale() as AppLocale;
  const { data: session, status: sessionStatus } = useSession();
  const searchParams = useSearchParams();
  const [state, setState] = useState<FormState>({ status: "idle" });
  const [offerings, setOfferings] = useState<Offering[]>([]);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [offeringId, setOfferingId] = useState<string>("");
  const [scheduledStart, setScheduledStart] = useState<string>("");
  const [notesClient, setNotesClient] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestFirstName, setGuestFirstName] = useState("");
  const [guestLastName, setGuestLastName] = useState("");
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [postalCode, setPostalCode] = useState("");

  const isAuthed = sessionStatus === "authenticated" && Boolean(session?.user);
  const disabled = useMemo(() => state.status === "submitting", [state.status]);
  const progressPct = useMemo(() => (step / 4) * 100, [step]);
  const bookPath = localizedPath(locale, "book");
  const signInHref = `/${locale}/signin?callbackUrl=${encodeURIComponent(`/${locale}${bookPath}`)}`;

  const guestEmailOk = useMemo(() => {
    const e = guestEmail.trim();
    return e.length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
  }, [guestEmail]);

  const step3ContinueDisabled =
    disabled || sessionStatus === "loading" || (!isAuthed && !guestEmailOk);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/catalog/offerings")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (cancelled || !json?.items) return;
        setOfferings(json.items as Offering[]);
        const items = json.items as Offering[];
        const preselect = searchParams.get("offeringId");
        if (!offeringId) {
          const chosen = preselect && items.some((o) => o.id === preselect) ? preselect : items[0]?.id;
          if (chosen) setOfferingId(chosen);
        }
      })
      .catch(() => null);
    return () => {
      cancelled = true;
    };
  }, [offeringId, searchParams]);

  function nextAvailableSlot() {
    const d = new Date();
    d.setMinutes(0, 0, 0);
    d.setHours(d.getHours() + 2);
    const pad = (n: number) => String(n).padStart(2, "0");
    const local = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
      d.getHours(),
    )}:${pad(d.getMinutes())}`;
    setScheduledStart(local);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (step !== 4) {
      return;
    }
    setState({ status: "submitting" });

    const body: Record<string, unknown> = {
      serviceOfferingId: offeringId,
      scheduledStart: new Date(scheduledStart).toISOString(),
      notesClient: notesClient.trim() ? notesClient.trim() : null,
      address: {
        line1,
        line2: null,
        city,
        region,
        postalCode,
        country: "CA",
      },
    };

    if (!isAuthed) {
      body.guest = {
        email: guestEmail.trim(),
        phone: guestPhone.trim() ? guestPhone.trim() : null,
        firstName: guestFirstName.trim() ? guestFirstName.trim() : null,
        lastName: guestLastName.trim() ? guestLastName.trim() : null,
        locale,
      };
    }

    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);

    if (!res) {
      setState({
        status: "error",
        message: label(locale, "Réseau indisponible. Réessaie.", "Network error. Please retry."),
      });
      return;
    }
    const json = (await res.json().catch(() => null)) as null | {
      publicRef?: string;
      error?: string;
    };
    if (!res.ok) {
      if (json?.error === "guest_contact_required") {
        setState({
          status: "error",
          message: label(locale, "Le courriel est requis pour confirmer.", "Email is required to confirm."),
        });
        return;
      }
      if (json?.error === "validation_failed") {
        setState({
          status: "error",
          message: label(locale, "Données invalides. Vérifie le formulaire.", "Invalid data. Check the form."),
        });
        return;
      }
      if (res.status === 401) {
        setState({
          status: "error",
          message: label(
            locale,
            "Session expirée. Reconnecte-toi ou remplis le courriel invité.",
            "Session expired. Sign in again or use guest email.",
          ),
        });
        return;
      }
      setState({
        status: "error",
        message: label(
          locale,
          "Impossible de réserver. Réessaie ou contacte-nous.",
          "Unable to book. Retry or contact us.",
        ),
      });
      return;
    }
    setState({ status: "success", publicRef: json?.publicRef ?? "—" });
  }

  return (
    <form onSubmit={onSubmit} className="mt-10 grid gap-6">
      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-foreground/70">
            {label(locale, "Étape", "Step")} {step}/4
          </p>
          <button
            type="button"
            onClick={() => setStep(1)}
            className="text-sm font-medium text-foreground/70 hover:text-foreground"
            disabled={disabled}
          >
            {label(locale, "Recommencer", "Restart")}
          </button>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-foreground/10">
          <div className="h-full bg-primary transition-[width]" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {step === 1 ? (
        <div className="grid gap-3">
          <h2 className="text-xl font-semibold tracking-tight">
            {label(locale, "Choisis un service", "Choose a service")}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {offerings.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setOfferingId(o.id)}
                className={cn(
                  "rounded-2xl p-5 text-left ring-1 transition-colors",
                  offeringId === o.id
                    ? "bg-primary text-primary-foreground ring-primary/20"
                    : "bg-background text-foreground ring-foreground/12 hover:bg-foreground/5",
                )}
                disabled={disabled}
              >
                <div className="text-base font-semibold tracking-tight">{o.title}</div>
                <div className={cn("mt-2 text-sm", offeringId === o.id ? "text-primary-foreground/80" : "text-foreground/70")}>
                  {o.durationMin} min · ${(o.priceCents / 100).toFixed(0)} CAD
                </div>
              </button>
            ))}
          </div>
          <div className="mt-2 flex gap-3">
            <Button
              type="button"
              size="lg"
              onClick={() => setStep(2)}
              disabled={disabled || !offeringId}
            >
              {label(locale, "Continuer", "Continue")}
            </Button>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="grid gap-4">
          <h2 className="text-xl font-semibold tracking-tight">
            {label(locale, "Choisis un créneau", "Pick a time")}
          </h2>
          <div className="grid gap-2">
            <label className="text-sm font-medium">{label(locale, "Date et heure", "Date and time")}</label>
            <input
              className="h-11 rounded-xl bg-background px-4 ring-1 ring-foreground/15 focus:outline-none focus:ring-4 focus:ring-foreground/20"
              type="datetime-local"
              value={scheduledStart}
              onChange={(e) => setScheduledStart(e.target.value)}
              required
              disabled={disabled}
            />
            <button
              type="button"
              onClick={nextAvailableSlot}
              className="mt-2 text-sm font-medium text-foreground/70 hover:text-foreground"
              disabled={disabled}
            >
              {label(locale, "Prochain créneau disponible", "Next available slot")}
            </button>
          </div>
          <div className="flex gap-3">
            <Button type="button" variant="secondary" onClick={() => setStep(1)} disabled={disabled}>
              {label(locale, "Retour", "Back")}
            </Button>
            <Button type="button" onClick={() => setStep(3)} disabled={disabled || !scheduledStart}>
              {label(locale, "Continuer", "Continue")}
            </Button>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="grid gap-4">
          <h2 className="text-xl font-semibold tracking-tight">
            {label(locale, "Adresse et détails", "Address and details")}
          </h2>
          {isAuthed ? (
            <p className="text-sm text-foreground/85">
              {label(locale, "Compte : ", "Signed in: ")}
              <span className="font-medium text-foreground">{session?.user?.email ?? ""}</span>
            </p>
          ) : (
            <div className="grid gap-4 rounded-2xl bg-surface/60 p-5 ring-1 ring-foreground/10">
              <p className="text-sm text-foreground/85">
                {label(
                  locale,
                  "Indique ton courriel pour la confirmation. Tu peux aussi ",
                  "Enter your email for confirmation. You can also ",
                )}
                <Link
                  href={signInHref}
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  {label(locale, "te connecter", "sign in")}
                </Link>
                {label(locale, ".", ".")}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid gap-2 sm:col-span-2">
                  <label className="text-sm font-medium" htmlFor="bw-guest-email">
                    {label(locale, "Courriel", "Email")}
                  </label>
                  <input
                    id="bw-guest-email"
                    type="email"
                    autoComplete="email"
                    className="h-11 rounded-xl bg-background px-4 ring-1 ring-foreground/15 focus:outline-none focus:ring-4 focus:ring-foreground/20"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    required
                    disabled={disabled}
                  />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium" htmlFor="bw-guest-phone">
                    {label(locale, "Téléphone (optionnel)", "Phone (optional)")}
                  </label>
                  <input
                    id="bw-guest-phone"
                    type="tel"
                    autoComplete="tel"
                    className="h-11 rounded-xl bg-background px-4 ring-1 ring-foreground/15 focus:outline-none focus:ring-4 focus:ring-foreground/20"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    disabled={disabled}
                  />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium" htmlFor="bw-guest-first">
                    {label(locale, "Prénom (optionnel)", "First name (optional)")}
                  </label>
                  <input
                    id="bw-guest-first"
                    autoComplete="given-name"
                    className="h-11 rounded-xl bg-background px-4 ring-1 ring-foreground/15 focus:outline-none focus:ring-4 focus:ring-foreground/20"
                    value={guestFirstName}
                    onChange={(e) => setGuestFirstName(e.target.value)}
                    disabled={disabled}
                  />
                </div>
                <div className="grid gap-2 sm:col-span-2 sm:grid-cols-1">
                  <label className="text-sm font-medium" htmlFor="bw-guest-last">
                    {label(locale, "Nom (optionnel)", "Last name (optional)")}
                  </label>
                  <input
                    id="bw-guest-last"
                    autoComplete="family-name"
                    className="h-11 rounded-xl bg-background px-4 ring-1 ring-foreground/15 focus:outline-none focus:ring-4 focus:ring-foreground/20"
                    value={guestLastName}
                    onChange={(e) => setGuestLastName(e.target.value)}
                    disabled={disabled}
                  />
                </div>
              </div>
            </div>
          )}
          <div className="grid gap-2">
            <label className="text-sm font-medium">{label(locale, "Adresse", "Address")}</label>
            <input
              autoComplete="street-address"
              className="h-11 rounded-xl bg-background px-4 ring-1 ring-foreground/15 focus:outline-none focus:ring-4 focus:ring-foreground/20"
              value={line1}
              onChange={(e) => setLine1(e.target.value)}
              required
              disabled={disabled}
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="grid gap-2">
              <label className="text-sm font-medium">{label(locale, "Ville", "City")}</label>
              <input
                autoComplete="address-level2"
                className="h-11 rounded-xl bg-background px-4 ring-1 ring-foreground/15 focus:outline-none focus:ring-4 focus:ring-foreground/20"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
                disabled={disabled}
              />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">{label(locale, "Province", "Province/State")}</label>
              <input
                autoComplete="address-level1"
                className="h-11 rounded-xl bg-background px-4 ring-1 ring-foreground/15 focus:outline-none focus:ring-4 focus:ring-foreground/20"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                required
                disabled={disabled}
              />
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="grid gap-2">
              <label className="text-sm font-medium">{label(locale, "Code postal", "Postal code")}</label>
              <input
                autoComplete="postal-code"
                className="h-11 rounded-xl bg-background px-4 ring-1 ring-foreground/15 focus:outline-none focus:ring-4 focus:ring-foreground/20"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                required
                disabled={disabled}
              />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">{label(locale, "Notes (optionnel)", "Notes (optional)")}</label>
              <input
                className="h-11 rounded-xl bg-background px-4 ring-1 ring-foreground/15 focus:outline-none focus:ring-4 focus:ring-foreground/20"
                value={notesClient}
                onChange={(e) => setNotesClient(e.target.value)}
                disabled={disabled}
              />
            </div>
          </div>
          <div className="flex gap-3">
            <Button type="button" variant="secondary" onClick={() => setStep(2)} disabled={disabled}>
              {label(locale, "Retour", "Back")}
            </Button>
            <Button type="button" onClick={() => setStep(4)} disabled={step3ContinueDisabled}>
              {label(locale, "Continuer", "Continue")}
            </Button>
          </div>
        </div>
      ) : null}

      {step === 4 ? (
        <div className="grid gap-4 rounded-2xl bg-surface p-6 ring-1 ring-foreground/10">
          <h2 className="text-xl font-semibold tracking-tight">
            {label(locale, "Confirmation", "Confirmation")}
          </h2>
          <p className="text-sm text-foreground/70">
            {label(locale, "Vérifie les infos puis confirme.", "Review then confirm.")}
          </p>
          <div className="flex flex-wrap gap-2 text-sm text-foreground/70">
            <span className="rounded-full bg-background px-3 py-1 ring-1 ring-foreground/10">
              {offerings.find((o) => o.id === offeringId)?.title ?? "—"}
            </span>
            <span className="rounded-full bg-background px-3 py-1 ring-1 ring-foreground/10">
              {scheduledStart || "—"}
            </span>
            <span className="rounded-full bg-background px-3 py-1 ring-1 ring-foreground/10">
              {city || "—"}
            </span>
            <span className="rounded-full bg-background px-3 py-1 ring-1 ring-foreground/10">
              {(isAuthed ? session?.user?.email : guestEmail.trim()) || "—"}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-3">
            <Button type="button" variant="secondary" onClick={() => setStep(3)} disabled={disabled}>
              {label(locale, "Retour", "Back")}
            </Button>
            <Button type="submit" size="lg" disabled={disabled}>
              {state.status === "submitting"
                ? label(locale, "Envoi…", "Sending…")
                : label(locale, "Confirmer", "Confirm")}
            </Button>
            {state.status === "success" ? (
              <p className="text-sm text-foreground/70">
                {label(locale, "Reçu. Référence", "Received. Reference")}{" "}
                <span className="font-medium text-foreground">{state.publicRef}</span>
              </p>
            ) : null}
            {state.status === "error" ? (
              <p className="text-sm text-red-600 dark:text-red-400">{state.message}</p>
            ) : null}
          </div>
        </div>
      ) : null}
    </form>
  );
}

