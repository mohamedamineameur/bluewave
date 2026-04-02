"use client";

import { useLocale } from "next-intl";
import { useMemo, useState } from "react";

import type { AppLocale } from "@/i18n/routing";
import { Button } from "@/ui/components/Button";
import { cn } from "@/ui/cn";

type Category = "pool" | "handyman";

type FormState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success"; publicRef: string }
  | { status: "error"; message: string };

function label(locale: AppLocale, fr: string, en: string): string {
  return locale === "fr" ? fr : en;
}

export function QuoteForm() {
  const locale = useLocale() as AppLocale;
  const [state, setState] = useState<FormState>({ status: "idle" });

  const initialCategory: Category = "pool";
  const [category, setCategory] = useState<Category>(initialCategory);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [preferredDates, setPreferredDates] = useState("");

  const disabled = useMemo(() => state.status === "submitting", [state.status]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState({ status: "submitting" });

    const payload = {
      locale,
      category,
      name,
      email,
      phone: phone.trim() ? phone.trim() : null,
      description,
      address: address.trim() ? address.trim() : null,
      preferredDates: preferredDates.trim() ? preferredDates.trim() : null,
    };

    const res = await fetch("/api/quotes", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => null);

    if (!res) {
      setState({
        status: "error",
        message: label(locale, "Réseau indisponible. Réessaie.", "Network error. Please retry."),
      });
      return;
    }

    if (!res.ok) {
      setState({
        status: "error",
        message: label(
          locale,
          "Impossible d’envoyer la demande. Vérifie les champs.",
          "Unable to submit. Please check your fields.",
        ),
      });
      return;
    }

    const json = (await res.json().catch(() => null)) as null | { publicRef?: string };
    setState({ status: "success", publicRef: json?.publicRef ?? "—" });
  }

  return (
    <form onSubmit={onSubmit} className="mt-10 grid gap-4">
      <div className="grid gap-2">
        <label className="text-sm font-medium">
          {label(locale, "Type de service", "Service type")}
        </label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setCategory("pool")}
            className={cn(
              "rounded-2xl px-4 py-3 text-left ring-1 transition-colors",
              category === "pool"
                ? "bg-foreground text-background ring-foreground/20"
                : "bg-background text-foreground ring-foreground/15 hover:bg-foreground/5",
            )}
            disabled={disabled}
          >
            {label(locale, "Piscines", "Pools")}
          </button>
          <button
            type="button"
            onClick={() => setCategory("handyman")}
            className={cn(
              "rounded-2xl px-4 py-3 text-left ring-1 transition-colors",
              category === "handyman"
                ? "bg-foreground text-background ring-foreground/20"
                : "bg-background text-foreground ring-foreground/15 hover:bg-foreground/5",
            )}
            disabled={disabled}
          >
            {label(locale, "Homme à tout faire", "Handyman")}
          </button>
        </div>
      </div>

      <div className="grid gap-2">
        <label className="text-sm font-medium">{label(locale, "Nom", "Name")}</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-11 rounded-xl bg-background px-4 ring-1 ring-foreground/15 focus:outline-none focus:ring-4 focus:ring-foreground/20"
          required
          disabled={disabled}
        />
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="grid gap-2">
          <label className="text-sm font-medium">{label(locale, "Email", "Email")}</label>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11 rounded-xl bg-background px-4 ring-1 ring-foreground/15 focus:outline-none focus:ring-4 focus:ring-foreground/20"
            type="email"
            required
            disabled={disabled}
          />
        </div>
        <div className="grid gap-2">
          <label className="text-sm font-medium">{label(locale, "Téléphone", "Phone")}</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-11 rounded-xl bg-background px-4 ring-1 ring-foreground/15 focus:outline-none focus:ring-4 focus:ring-foreground/20"
            placeholder={label(locale, "Optionnel", "Optional")}
            disabled={disabled}
          />
        </div>
      </div>

      <div className="grid gap-2">
        <label className="text-sm font-medium">
          {label(locale, "Adresse (optionnel)", "Address (optional)")}
        </label>
        <input
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="h-11 rounded-xl bg-background px-4 ring-1 ring-foreground/15 focus:outline-none focus:ring-4 focus:ring-foreground/20"
          disabled={disabled}
        />
      </div>

      <div className="grid gap-2">
        <label className="text-sm font-medium">
          {label(locale, "Décris ton besoin", "Describe your request")}
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="min-h-32 rounded-xl bg-background px-4 py-3 ring-1 ring-foreground/15 focus:outline-none focus:ring-4 focus:ring-foreground/20"
          required
          disabled={disabled}
        />
      </div>

      <div className="grid gap-2">
        <label className="text-sm font-medium">
          {label(locale, "Dates préférées (optionnel)", "Preferred dates (optional)")}
        </label>
        <input
          value={preferredDates}
          onChange={(e) => setPreferredDates(e.target.value)}
          className="h-11 rounded-xl bg-background px-4 ring-1 ring-foreground/15 focus:outline-none focus:ring-4 focus:ring-foreground/20"
          disabled={disabled}
        />
      </div>

      <div className="mt-2 flex items-center gap-3">
        <Button size="lg" disabled={disabled}>
          {state.status === "submitting"
            ? label(locale, "Envoi…", "Sending…")
            : label(locale, "Envoyer la demande", "Submit request")}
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
    </form>
  );
}

