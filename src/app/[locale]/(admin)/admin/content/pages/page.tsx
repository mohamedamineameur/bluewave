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

  const title = locale === "en" ? "CMS pages" : "Pages CMS";
  const lead =
    locale === "en"
      ? "Draft pages stay in the admin only. Check Published on each page and save: then it appears in the public header menu and at /en/cms/your-slug (and /fr/…)."
      : "Les brouillons restent dans l’admin seulement. Cochez « Publiée » sur chaque page et enregistrez : elle apparaît alors dans le menu du site et sous /fr/cms/votre-slug (et /en/…).";

  return (
    <Container className="py-8 sm:py-10">
      <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm text-foreground/80">{lead}</p>

      <div className="mt-8">
        <CmsNewPageForm locale={locale as "fr" | "en"} />
      </div>

      <div className="mt-10 overflow-x-auto rounded-2xl ring-1 ring-foreground/10">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-foreground/5 text-left">
            <tr>
              <th className="px-4 py-3 font-medium">{locale === "en" ? "Title" : "Titre"}</th>
              <th className="px-4 py-3 font-medium">slug</th>
              <th className="px-4 py-3 font-medium">{locale === "en" ? "Language" : "Langue"}</th>
              <th className="px-4 py-3 font-medium">{locale === "en" ? "Published" : "Publié"}</th>
              <th className="px-4 py-3 font-medium">{locale === "en" ? "Updated" : "Màj"}</th>
            </tr>
          </thead>
          <tbody>
            {pages.map((p) => (
              <tr key={p.id} className="border-t border-foreground/10">
                <td className="px-4 py-3 font-medium text-foreground">
                  <Link href={`/${locale}/admin/content/pages/${p.id}`} className="hover:underline">
                    {p.title}
                  </Link>
                </td>
                <td className="px-4 py-3 font-mono text-xs">{p.slug}</td>
                <td className="px-4 py-3">{p.locale}</td>
                <td className="px-4 py-3">
                  {p.published ? (locale === "en" ? "Yes" : "Oui") : locale === "en" ? "Draft" : "Brouillon"}
                </td>
                <td className="px-4 py-3 text-foreground/75">
                  {p.updatedAt ? new Date(p.updatedAt).toLocaleString(locale === "fr" ? "fr-CA" : "en-CA") : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {pages.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-foreground/70">
            {locale === "en" ? "No pages yet." : "Aucune page pour le moment."}
          </p>
        ) : null}
      </div>
    </Container>
  );
}
