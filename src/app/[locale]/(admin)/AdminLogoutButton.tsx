"use client";

import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";

import type { AppLocale } from "@/i18n/routing";
import { Button } from "@/ui/components/Button";

export function AdminLogoutButton() {
  const locale = useLocale() as AppLocale;
  const router = useRouter();

  return (
    <Button
      size="sm"
      variant="secondary"
      className="min-h-11 shrink-0"
      onClick={async () => {
        await fetch("/api/admin/auth/logout", { method: "POST" });
        router.replace(`/${locale}/admin/signin`);
        router.refresh();
      }}
    >
      {locale === "fr" ? "Déconnexion" : "Log out"}
    </Button>
  );
}

