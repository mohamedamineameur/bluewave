"use client";

import { useLocale } from "next-intl";
import { useEffect, useState } from "react";

import type { AppLocale } from "@/i18n/routing";
import { Button } from "@/ui/components/Button";

type Offering = {
  id: string;
  categoryId: string;
  slug: string;
  titleFr: string;
  titleEn: string;
  baseDurationMin: number;
  basePriceCents: number;
  isActive: boolean;
};

type Category = {
  id: string;
  key: string;
  titleFr: string;
  titleEn: string;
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

export function CatalogAdminPanel() {
  const locale = useLocale() as AppLocale;
  const [items, setItems] = useState<Offering[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newItem, setNewItem] = useState({
    categoryId: "",
    slug: "",
    titleFr: "",
    titleEn: "",
    baseDurationMin: 60,
    basePriceCents: 10000,
    isActive: true,
  });

  const fieldClass = "h-11 w-full rounded-lg border border-foreground/15 bg-background px-3 text-sm";
  const labelClass = "text-xs font-medium text-foreground/65";

  async function loadData() {
    const [offeringsRes, categoriesRes] = await Promise.all([
      fetch("/api/admin/catalog/offerings"),
      fetch("/api/admin/catalog/categories"),
    ]);
    const [offeringsJson, categoriesJson] = await Promise.all([
      offeringsRes.ok ? offeringsRes.json() : Promise.resolve(null),
      categoriesRes.ok ? categoriesRes.json() : Promise.resolve(null),
    ]);
    setItems(offeringsJson?.items ?? []);
    const loadedCategories = categoriesJson?.items ?? [];
    setCategories(loadedCategories);
    if (!newItem.categoryId && loadedCategories[0]?.id) {
      setNewItem((prev) => ({ ...prev, categoryId: loadedCategories[0].id }));
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/admin/catalog/offerings"), fetch("/api/admin/catalog/categories")])
      .then(async ([offeringsRes, categoriesRes]) => {
        const [offeringsJson, categoriesJson] = await Promise.all([
          offeringsRes.ok ? offeringsRes.json() : Promise.resolve(null),
          categoriesRes.ok ? categoriesRes.json() : Promise.resolve(null),
        ]);
        if (!active) return;
        setItems(offeringsJson?.items ?? []);
        const loadedCategories = categoriesJson?.items ?? [];
        setCategories(loadedCategories);
        if (loadedCategories[0]?.id) {
          setNewItem((prev) =>
            prev.categoryId ? prev : { ...prev, categoryId: loadedCategories[0].id as string },
          );
        }
      })
      .catch(() => {
        if (!active) return;
        setError(copy(locale, "Impossible de charger le catalogue.", "Unable to load catalog."));
      });
    return () => {
      active = false;
    };
  }, [locale]);

  async function save(item: Offering) {
    setBusyId(item.id);
    setError(null);
    const response = await fetch(`/api/admin/catalog/offerings/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titleFr: item.titleFr,
        titleEn: item.titleEn,
        baseDurationMin: item.baseDurationMin,
        basePriceCents: item.basePriceCents,
        isActive: item.isActive,
      }),
    });
    setBusyId(null);
    if (!response.ok) {
      setError(copy(locale, "La mise à jour a échoué.", "Update failed."));
    }
  }

  async function createOffering() {
    setError(null);
    setIsCreating(true);
    const response = await fetch("/api/admin/catalog/offerings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newItem),
    });
    setIsCreating(false);
    if (!response.ok) {
      setError(
        copy(
          locale,
          "Création impossible : vérifie l’identifiant (slug) et la catégorie.",
          "Creation failed: check slug and category.",
        ),
      );
      return;
    }
    await loadData();
    setNewItem((prev) => ({ ...prev, slug: "", titleFr: "", titleEn: "" }));
  }

  async function deleteOffering(id: string) {
    setBusyId(id);
    setError(null);
    const response = await fetch(`/api/admin/catalog/offerings/${id}`, { method: "DELETE" });
    setBusyId(null);
    if (!response.ok) {
      setError(copy(locale, "La suppression a échoué.", "Delete failed."));
      return;
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  return (
    <div className="mt-6 space-y-4 sm:mt-8">
      {error ? (
        <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</p>
      ) : null}

      <div className="rounded-2xl border border-foreground/10 p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-foreground">
          {copy(locale, "Ajouter une prestation", "Add a service offering")}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-7">
          <div className="2xl:col-span-1">
            <p className={labelClass}>{copy(locale, "Catégorie", "Category")}</p>
            <select
              value={newItem.categoryId}
              onChange={(event) => setNewItem((prev) => ({ ...prev, categoryId: event.target.value }))}
              className={`mt-1 ${fieldClass}`}
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {locale === "fr" ? category.titleFr : category.titleEn}
                </option>
              ))}
            </select>
          </div>
          <div>
            <p className={labelClass}>{copy(locale, "Identifiant (URL)", "URL slug")}</p>
            <input
              value={newItem.slug}
              onChange={(event) => setNewItem((prev) => ({ ...prev, slug: event.target.value }))}
              className={`mt-1 ${fieldClass}`}
              placeholder="pool-opening"
            />
          </div>
          <div>
            <p className={labelClass}>{copy(locale, "Titre FR", "Title FR")}</p>
            <input
              value={newItem.titleFr}
              onChange={(event) => setNewItem((prev) => ({ ...prev, titleFr: event.target.value }))}
              className={`mt-1 ${fieldClass}`}
            />
          </div>
          <div>
            <p className={labelClass}>{copy(locale, "Titre EN", "Title EN")}</p>
            <input
              value={newItem.titleEn}
              onChange={(event) => setNewItem((prev) => ({ ...prev, titleEn: event.target.value }))}
              className={`mt-1 ${fieldClass}`}
            />
          </div>
          <div>
            <p className={labelClass}>{copy(locale, "Durée (minutes)", "Duration (min)")}</p>
            <input
              type="number"
              value={newItem.baseDurationMin}
              onChange={(event) =>
                setNewItem((prev) => ({ ...prev, baseDurationMin: Number(event.target.value) || 0 }))
              }
              className={`mt-1 ${fieldClass}`}
            />
          </div>
          <div>
            <p className={labelClass}>{copy(locale, "Prix (sous-totaux en cents)", "Price (cents)")}</p>
            <input
              type="number"
              value={newItem.basePriceCents}
              onChange={(event) =>
                setNewItem((prev) => ({ ...prev, basePriceCents: Number(event.target.value) || 0 }))
              }
              className={`mt-1 ${fieldClass}`}
            />
            <p className="mt-1 text-xs text-foreground/60">
              ≈ {formatMoney(newItem.basePriceCents, "CAD", locale)}
            </p>
          </div>
          <div className="flex items-end gap-2 2xl:col-span-1">
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={newItem.isActive}
                onChange={(event) => setNewItem((prev) => ({ ...prev, isActive: event.target.checked }))}
              />
              {copy(locale, "Afficher sur le site", "Visible on site")}
            </label>
          </div>
          <div className="flex items-end sm:col-span-2 lg:col-span-3 xl:col-span-4 2xl:col-span-7">
            <Button onClick={createOffering} disabled={isCreating} className="min-h-11 w-full sm:w-auto">
              {isCreating
                ? copy(locale, "Création…", "Creating…")
                : copy(locale, "Créer la prestation", "Create offering")}
            </Button>
          </div>
        </div>
      </div>

      <div className="space-y-3 lg:hidden">
        {items.map((item) => (
          <div key={item.id} className="rounded-2xl border border-foreground/10 bg-background p-4 shadow-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-mono text-sm font-medium">{item.slug}</span>
              <span className="text-xs text-foreground/65">
                {categories.find((c) => c.id === item.categoryId)?.[locale === "fr" ? "titleFr" : "titleEn"] ??
                  item.categoryId}
              </span>
            </div>
            <p className="mt-2 text-lg font-semibold text-foreground">
              {formatMoney(item.basePriceCents, "CAD", locale)}{" "}
              <span className="text-sm font-normal text-foreground/70">
                · {item.baseDurationMin} {copy(locale, "min", "min")}
              </span>
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <p className={labelClass}>{copy(locale, "Titre français", "French title")}</p>
                <input
                  value={item.titleFr}
                  onChange={(event) =>
                    setItems((prev) =>
                      prev.map((p) => (p.id === item.id ? { ...p, titleFr: event.target.value } : p)),
                    )
                  }
                  className={`mt-1 ${fieldClass}`}
                />
              </div>
              <div>
                <p className={labelClass}>{copy(locale, "Titre anglais", "English title")}</p>
                <input
                  value={item.titleEn}
                  onChange={(event) =>
                    setItems((prev) =>
                      prev.map((p) => (p.id === item.id ? { ...p, titleEn: event.target.value } : p)),
                    )
                  }
                  className={`mt-1 ${fieldClass}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className={labelClass}>{copy(locale, "Durée (min)", "Duration")}</p>
                  <input
                    type="number"
                    value={item.baseDurationMin}
                    onChange={(event) =>
                      setItems((prev) =>
                        prev.map((p) =>
                          p.id === item.id ? { ...p, baseDurationMin: Number(event.target.value) || 0 } : p,
                        ),
                      )
                    }
                    className={`mt-1 ${fieldClass}`}
                  />
                </div>
                <div>
                  <p className={labelClass}>{copy(locale, "Prix (¢)", "Price (¢)")}</p>
                  <input
                    type="number"
                    value={item.basePriceCents}
                    onChange={(event) =>
                      setItems((prev) =>
                        prev.map((p) =>
                          p.id === item.id ? { ...p, basePriceCents: Number(event.target.value) || 0 } : p,
                        ),
                      )
                    }
                    className={`mt-1 ${fieldClass}`}
                  />
                </div>
              </div>
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={item.isActive}
                  onChange={(event) =>
                    setItems((prev) =>
                      prev.map((p) => (p.id === item.id ? { ...p, isActive: event.target.checked } : p)),
                    )
                  }
                />
                {copy(locale, "Visible sur le site", "Published")}
              </label>
            </div>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Button
                className="min-h-11 flex-1"
                onClick={() => save(item)}
                disabled={busyId === item.id}
              >
                {busyId === item.id
                  ? copy(locale, "Enregistrement…", "Saving…")
                  : copy(locale, "Enregistrer", "Save")}
              </Button>
              <Button
                variant="secondary"
                className="min-h-11 flex-1"
                onClick={() => deleteOffering(item.id)}
                disabled={busyId === item.id}
              >
                {copy(locale, "Supprimer", "Delete")}
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="hidden overflow-x-auto rounded-2xl ring-1 ring-foreground/10 lg:block">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-foreground/5 text-left text-foreground/75">
            <tr>
              <th className="px-4 py-3 font-medium">{copy(locale, "Catégorie", "Category")}</th>
              <th className="px-4 py-3 font-medium">{copy(locale, "Slug", "Slug")}</th>
              <th className="px-4 py-3 font-medium">FR</th>
              <th className="px-4 py-3 font-medium">EN</th>
              <th className="px-4 py-3 font-medium">{copy(locale, "Min", "Min")}</th>
              <th className="px-4 py-3 font-medium">{copy(locale, "Prix", "Price")}</th>
              <th className="px-4 py-3 font-medium">{copy(locale, "Actif", "Active")}</th>
              <th className="px-4 py-3 font-medium">{copy(locale, "Actions", "Actions")}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t border-foreground/10">
                <td className="px-4 py-3">
                  {categories.find((category) => category.id === item.categoryId)?.[locale === "fr" ? "titleFr" : "titleEn"] ??
                    item.categoryId}
                </td>
                <td className="px-4 py-3 font-medium">{item.slug}</td>
                <td className="px-4 py-3">
                  <input
                    value={item.titleFr}
                    onChange={(event) =>
                      setItems((prev) =>
                        prev.map((p) => (p.id === item.id ? { ...p, titleFr: event.target.value } : p)),
                      )
                    }
                    className="h-9 w-full min-w-[8rem] rounded-lg border border-foreground/15 bg-background px-2"
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    value={item.titleEn}
                    onChange={(event) =>
                      setItems((prev) =>
                        prev.map((p) => (p.id === item.id ? { ...p, titleEn: event.target.value } : p)),
                      )
                    }
                    className="h-9 w-full min-w-[8rem] rounded-lg border border-foreground/15 bg-background px-2"
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    value={item.baseDurationMin}
                    onChange={(event) =>
                      setItems((prev) =>
                        prev.map((p) =>
                          p.id === item.id ? { ...p, baseDurationMin: Number(event.target.value) || 0 } : p,
                        ),
                      )
                    }
                    className="h-9 w-20 rounded-lg border border-foreground/15 bg-background px-2"
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    value={item.basePriceCents}
                    onChange={(event) =>
                      setItems((prev) =>
                        prev.map((p) =>
                          p.id === item.id ? { ...p, basePriceCents: Number(event.target.value) || 0 } : p,
                        ),
                      )
                    }
                    className="h-9 w-24 rounded-lg border border-foreground/15 bg-background px-2"
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={item.isActive}
                    onChange={(event) =>
                      setItems((prev) =>
                        prev.map((p) => (p.id === item.id ? { ...p, isActive: event.target.checked } : p)),
                      )
                    }
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => save(item)} disabled={busyId === item.id}>
                      {busyId === item.id
                        ? copy(locale, "En cours…", "Saving…")
                        : copy(locale, "Enregistrer", "Save")}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => deleteOffering(item.id)}
                      disabled={busyId === item.id}
                    >
                      {copy(locale, "Supprimer", "Delete")}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
