"use client";

import Link from "next/link";
import { useLocale } from "next-intl";

import type { AppLocale } from "@/i18n/routing";
import { cn } from "@/ui/cn";

function copy(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
}

type HubCardProps = {
  href: string;
  step: number;
  title: string;
  description: string;
  cta: string;
  emphasize?: boolean;
  isAnchor?: boolean;
};

function HubCard({ href, step, title, description, cta, emphasize, isAnchor }: HubCardProps) {
  const className = cn(
    "group flex flex-col rounded-2xl border p-5 transition-colors sm:p-6",
    emphasize
      ? "border-primary/30 bg-primary/[0.06] ring-1 ring-primary/15"
      : "border-foreground/10 bg-background hover:border-foreground/20",
  );

  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
            emphasize ? "bg-primary text-primary-foreground" : "bg-foreground/10 text-foreground",
          )}
          aria-hidden="true"
        >
          {step}
        </span>
      </div>
      <h3 className="mt-4 text-base font-semibold leading-snug text-foreground">{title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-foreground/75">{description}</p>
      <span
        className={cn(
          "mt-4 inline-flex text-sm font-medium",
          emphasize ? "text-primary" : "text-foreground group-hover:underline",
        )}
      >
        {cta}
      </span>
    </>
  );

  if (isAnchor) {
    return (
      <a href={href} className={cn(className, "no-underline")}>
        {inner}
      </a>
    );
  }

  return (
    <Link href={href} className={cn(className, "no-underline")}>
      {inner}
    </Link>
  );
}

export function ContentHub() {
  const locale = useLocale() as AppLocale;
  const base = `/${locale}/admin/content`;

  return (
    <div className="rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-5 sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-wider text-foreground/55">
        {copy(locale, "Par où commencer ?", "Where to start?")}
      </p>
      <h2 className="mt-2 text-lg font-semibold text-foreground">
        {copy(locale, "Quatre actions, sans jargon", "Four simple actions")}
      </h2>
      <p className="mt-2 max-w-3xl text-sm text-foreground/75">
        {copy(
          locale,
          "Vous modifiez ce que les visiteurs voient sur le site. Pas besoin de connaître le HTML ni la structure technique : suivez les étapes ci-dessous ou ouvrez une section plus bas.",
          "You change what visitors see. You do not need to know HTML or how websites are built: use the cards below or scroll to a section.",
        )}
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <HubCard
          href={`/${locale}/admin/content/builder`}
          step={1}
          emphasize
          title={copy(locale, "Apparence et page d'accueil", "Look and home page")}
          description={copy(
            locale,
            "Couleurs, textes d’introduction, blocs visibles en haut du site. Aperçu et publication en quelques clics.",
            "Colors, intro text, blocks at the top of your site. Preview and publish in a few clicks.",
          )}
          cta={copy(locale, "Ouvrir l’éditeur visuel", "Open the visual editor")}
        />
        <HubCard
          href={`${base}/pages`}
          step={2}
          title={copy(locale, "Pages supplémentaires", "Extra pages")}
          description={copy(
            locale,
            "Par exemple « À propos », « Nos garanties » : une page avec texte et boutons, ajoutée au menu quand vous la publiez.",
            "For example “About” or “Warranty”: a page with text and buttons, added to the menu when you publish it.",
          )}
          cta={copy(locale, "Créer ou modifier une page", "Create or edit a page")}
        />
        <HubCard
          href={`${base}#coordonnees`}
          step={3}
          isAnchor
          title={copy(locale, "Téléphone et courriel", "Phone and email")}
          description={copy(
            locale,
            "Ce que les clients voient pour vous joindre (en-tête, fiches, etc.).",
            "What customers see to reach you (header, pages, etc.).",
          )}
          cta={copy(locale, "Aller aux coordonnées", "Go to contact details")}
        />
        <HubCard
          href={`${base}#pied-de-page`}
          step={4}
          isAnchor
          title={copy(locale, "Pied de page et liens", "Footer and links")}
          description={copy(
            locale,
            "Colonnes du bas du site : titres et liens (internes ou externes).",
            "Bottom sections of the site: titles and links (internal or external).",
          )}
          cta={copy(locale, "Aller au pied de page", "Go to footer")}
        />
      </div>
    </div>
  );
}
