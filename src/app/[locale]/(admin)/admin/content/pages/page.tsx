import { getLocale } from "next-intl/server";
import Link from "next/link";

import { requireRole } from "@/server/auth/guards";
import { getDb } from "@/server/db";
import { CmsPage } from "@/server/db/models/CmsPage";
import { Container } from "@/ui/components/Container";

import { CmsNewPageForm } from "./CmsNewPageForm";

export default async function AdminCmsPagesListPage() {
  const locale = await getLocale();
  await requireRole(locale, ["admin"]);
  getDb();
  const pages = await CmsPage.findAll({
    order: [["updatedAt", "DESC"]],
    limit: 200,
  });

  const isFr = locale === "fr";
  const title = isFr ? "Pages supplémentaires" : "Extra pages";
  const lead = isFr
    ? "Ajoutez des pages comme « À propos » ou « Politique de confidentialité ». Elles apparaissent sur votre site seulement après publication."
    : "Add pages like “About” or “Privacy policy”. They only appear on your site after you publish them.";
  const steps = isFr
    ? [
        "La nouvelle page est toujours un brouillon au départ.",
        "Ouvrez la page, rédigez le contenu, puis cochez « Publiée ».",
        "Enregistrez : le lien apparaît dans le menu du haut du site.",
      ]
    : [
        "A new page always starts as a draft.",
        "Open it, write the content, then check Published.",
        "Save: the link appears in the site’s top menu.",
      ];

  const langLabel = (l: string) => (l === "fr" ? (isFr ? "Français" : "French") : isFr ? "Anglais" : "English");

  return (
    <Container className="py-8 sm:py-10">
      <Link
        href={`/${locale}/admin/content`}
        className="inline-flex text-sm font-medium text-foreground/80 underline-offset-4 hover:text-foreground hover:underline"
      >
        {isFr ? "← Retour au contenu du site" : "← Back to site content"}
      </Link>

      <h1 className="mt-6 text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm text-foreground/80">{lead}</p>

      <ol className="mt-4 max-w-2xl list-decimal space-y-1 pl-5 text-sm text-foreground/80">
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>

      <div className="mt-8">
        <CmsNewPageForm locale={locale as "fr" | "en"} />
      </div>

      <h2 className="mt-10 text-base font-semibold text-foreground">
        {isFr ? "Vos pages" : "Your pages"}
      </h2>
      {pages.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-foreground/20 px-4 py-10 text-center text-sm text-foreground/70">
          {isFr
            ? "Vous n’avez pas encore de page. Remplissez le formulaire ci-dessus pour créer la première."
            : "You don’t have any pages yet. Use the form above to create the first one."}
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {pages.map((p) => {
            const updated = p.updatedAt ? new Date(p.updatedAt).toLocaleString(isFr ? "fr-CA" : "en-CA") : "—";
            const publicPath = `/${p.locale}/cms/${p.slug}`;
            return (
              <li
                key={p.id}
                className="rounded-2xl border border-foreground/10 bg-background p-4 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:p-5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground">{p.title}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        p.published
                          ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-200"
                          : "bg-foreground/10 text-foreground/80"
                      }`}
                    >
                      {p.published ? (isFr ? "Publiée" : "Published") : isFr ? "Brouillon" : "Draft"}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-foreground/65">{publicPath}</p>
                  <p className="mt-1 text-xs text-foreground/60">
                    {langLabel(String(p.locale))}
                    {" · "}
                    {isFr ? `Dernière modification : ${updated}` : `Last updated: ${updated}`}
                  </p>
                </div>
                <div className="mt-4 shrink-0 sm:mt-0">
                  <Link
                    href={`/${locale}/admin/content/pages/${p.id}`}
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/35 sm:w-auto"
                  >
                    {isFr ? "Modifier" : "Edit"}
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Container>
  );
}
