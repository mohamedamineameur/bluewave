import type { RoleKey } from "@/server/auth/rbac";

export type AdminNavItem = {
  segment: string;
  labelFr: string;
  labelEn: string;
  match?: "exact";
  allowedRoles: RoleKey[];
};

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    segment: "/admin",
    labelFr: "Tableau de bord",
    labelEn: "Dashboard",
    match: "exact",
    allowedRoles: ["admin", "staff"],
  },
  {
    segment: "/admin/bookings",
    labelFr: "Rendez-vous",
    labelEn: "Appointments",
    allowedRoles: ["admin", "staff"],
  },
  {
    segment: "/admin/quotes",
    labelFr: "Soumissions",
    labelEn: "Quote requests",
    allowedRoles: ["admin", "staff"],
  },
  {
    segment: "/admin/my-bookings",
    labelFr: "Mes interventions",
    labelEn: "My jobs",
    allowedRoles: ["admin", "staff"],
  },
  {
    segment: "/admin/catalog",
    labelFr: "Catalogue",
    labelEn: "Catalog",
    allowedRoles: ["admin"],
  },
  {
    segment: "/admin/content",
    labelFr: "Contenu du site",
    labelEn: "Site content",
    allowedRoles: ["admin"],
  },
  {
    segment: "/admin/content/pages",
    labelFr: "Pages supplémentaires",
    labelEn: "Extra pages",
    allowedRoles: ["admin"],
  },
  {
    segment: "/admin/notifications",
    labelFr: "Notifications",
    labelEn: "Notifications",
    allowedRoles: ["admin"],
  },
  {
    segment: "/admin/payments",
    labelFr: "Paiements",
    labelEn: "Payments",
    allowedRoles: ["admin"],
  },
];

export function adminNavItemsForRoles(roles: RoleKey[]): AdminNavItem[] {
  return ADMIN_NAV_ITEMS.filter((item) => item.allowedRoles.some((role) => roles.includes(role)));
}

export function adminNavHref(locale: string, segment: string) {
  return `/${locale}${segment}`;
}
