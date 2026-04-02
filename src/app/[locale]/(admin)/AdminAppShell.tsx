"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import type { AppLocale } from "@/i18n/routing";
import type { RoleKey } from "@/server/auth/rbac";
import { cn } from "@/ui/cn";

import { AdminLogoutButton } from "./AdminLogoutButton";
import { adminNavHref, adminNavItemsForRoles } from "./adminNavConfig";

function navLabel(locale: AppLocale, fr: string, en: string) {
  return locale === "fr" ? fr : en;
}

export function AdminAppShell({
  children,
  roles,
}: Readonly<{ children: ReactNode; roles: RoleKey[] }>) {
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const navItems = adminNavItemsForRoles(roles);
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => closeBtnRef.current?.focus(), 0);
    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="sticky top-0 z-30 border-b border-foreground/10 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto box-border flex h-14 w-[90vw] max-w-[90vw] items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href={`/${locale}/admin`}
            className="min-h-11 min-w-0 shrink truncate text-sm font-semibold tracking-tight text-foreground sm:text-base"
          >
            {navLabel(locale, "Admin BlueWave", "BlueWave Admin")}
          </Link>

          <nav
            className="hidden items-center gap-1 lg:flex lg:flex-wrap lg:justify-end"
            aria-label={navLabel(locale, "Navigation administration", "Admin navigation")}
          >
            {navItems.map((item) => {
              const href = adminNavHref(locale, item.segment);
              const active =
                item.match === "exact" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={item.segment}
                  href={href}
                  className={cn(
                    "rounded-full px-3 py-2 text-sm font-medium transition-colors",
                    active ? "bg-foreground/10 text-foreground" : "text-foreground/75 hover:bg-foreground/5 hover:text-foreground",
                  )}
                >
                  {navLabel(locale, item.labelFr, item.labelEn)}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <AdminLogoutButton />
            <button
              type="button"
              className="grid size-11 place-items-center rounded-xl ring-1 ring-foreground/15 lg:hidden"
              aria-expanded={open}
              aria-controls={panelId}
              aria-label={navLabel(locale, "Ouvrir le menu", "Open menu")}
              onClick={() => setOpen(true)}
            >
              <span className="sr-only">{navLabel(locale, "Menu", "Menu")}</span>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 7h16M4 12h16M4 17h16"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-labelledby={`${panelId}-title`}>
          <button
            type="button"
            className="absolute inset-0 bg-black/45"
            aria-label={navLabel(locale, "Fermer le menu", "Close menu")}
            onClick={close}
          />
          <div
            id={panelId}
            className="absolute right-0 top-0 flex h-full w-[min(100vw-2rem,20rem)] flex-col border-l border-foreground/10 bg-background shadow-xl"
          >
            <div className="flex h-14 items-center justify-between border-b border-foreground/10 px-4">
              <p id={`${panelId}-title`} className="text-sm font-semibold text-foreground">
                {navLabel(locale, "Menu", "Menu")}
              </p>
              <button
                ref={closeBtnRef}
                type="button"
                className="grid size-11 place-items-center rounded-xl ring-1 ring-foreground/15"
                onClick={close}
                aria-label={navLabel(locale, "Fermer", "Close")}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M6 6l12 12M18 6L6 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
            <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3" aria-label={navLabel(locale, "Sections", "Sections")}>
              {navItems.map((item) => {
                const href = adminNavHref(locale, item.segment);
                const active =
                  item.match === "exact" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <Link
                    key={item.segment}
                    href={href}
                    onClick={close}
                    className={cn(
                      "min-h-11 rounded-xl px-4 py-3 text-sm font-medium",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground hover:bg-foreground/5",
                    )}
                  >
                    {navLabel(locale, item.labelFr, item.labelEn)}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      ) : null}

      <div className="relative flex w-full min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
