"use client";

import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { cn } from "@/ui/cn";

export type MobileMenuItem = { href: string; label: string };

export function MobileMenu({
  items,
  currentLocale,
  bookHref,
  bookLabel,
}: {
  items: MobileMenuItem[];
  currentLocale: "fr" | "en";
  bookHref: string;
  bookLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const nextLocale = currentLocale === "fr" ? "en" : "fr";
  const t = useTranslations("MobileMenu");

  return (
    <>
      <button
        type="button"
        aria-label={t("menu")}
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={cn(
          "grid size-10 place-items-center rounded-full ring-1 ring-foreground/15",
          "bg-background/80 backdrop-blur transition-colors hover:bg-background",
        )}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M5 7h14M5 12h14M5 17h14"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {open ? (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label={t("close")}
            className="absolute inset-0 bg-black/35"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-4 top-4 w-[min(92vw,360px)] rounded-3xl bg-background/95 p-4 ring-1 ring-foreground/12 backdrop-blur">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="relative size-12 overflow-hidden rounded-3xl ring-1 ring-foreground/10">
                  <Image src="/logo.png" alt="BlueWave" fill sizes="48px" className="object-cover" />
                </span>
                <div className="text-sm font-semibold tracking-tight">BlueWave</div>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/${nextLocale}`}
                  onClick={() => setOpen(false)}
                  className="grid h-9 w-12 place-items-center rounded-full bg-surface text-xs font-semibold text-foreground ring-1 ring-foreground/12"
                  aria-label={t("switchLanguage")}
                >
                  {nextLocale.toUpperCase()}
                </Link>
                <button
                  type="button"
                  aria-label={t("close")}
                  onClick={() => setOpen(false)}
                  className="grid size-9 place-items-center rounded-full ring-1 ring-foreground/15 hover:bg-foreground/5"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <path
                      d="M7 7l10 10M17 7L7 17"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>
            </div>

            <div className="mt-3 grid gap-1">
              {items.map((it) => (
                <Link
                  key={it.href}
                  href={it.href}
                  onClick={() => setOpen(false)}
                  className="rounded-2xl px-3 py-3 text-sm font-medium text-foreground hover:bg-foreground/5"
                >
                  {it.label}
                </Link>
              ))}
            </div>

            <div className="mt-4">
              <Link
                href={bookHref}
                onClick={() => setOpen(false)}
                className="flex h-11 w-full items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
              >
                {bookLabel}
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

