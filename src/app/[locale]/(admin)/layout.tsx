import type { Metadata } from "next";
import type { ReactNode } from "react";

import { getLocale } from "next-intl/server";

import { requireRole } from "@/server/auth/guards";

import { AdminAppShell } from "./AdminAppShell";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  const locale = await getLocale();
  const { roles } = await requireRole(locale, ["admin", "staff"]);
  return <AdminAppShell roles={roles}>{children}</AdminAppShell>;
}

