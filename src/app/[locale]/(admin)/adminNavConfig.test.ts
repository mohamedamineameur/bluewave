import { describe, expect, it } from "vitest";

import { ADMIN_NAV_ITEMS, adminNavItemsForRoles } from "./adminNavConfig";

describe("adminNavItemsForRoles", () => {
  it("shows only operational segments for staff-only users", () => {
    const items = adminNavItemsForRoles(["staff"]);
    const segments = items.map((i) => i.segment);
    expect(segments).toEqual([
      "/admin",
      "/admin/bookings",
      "/admin/quotes",
      "/admin/my-bookings",
    ]);
    expect(items).toHaveLength(4);
  });

  it("shows full navigation when user has admin role", () => {
    const items = adminNavItemsForRoles(["admin"]);
    expect(items).toEqual(ADMIN_NAV_ITEMS);
  });

  it("shows full navigation when user has both admin and staff", () => {
    const items = adminNavItemsForRoles(["staff", "admin"]);
    expect(items).toHaveLength(ADMIN_NAV_ITEMS.length);
  });

  it("shows nothing when roles are empty", () => {
    expect(adminNavItemsForRoles([])).toEqual([]);
  });
});
