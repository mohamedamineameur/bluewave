import { describe, expect, it, vi } from "vitest";

vi.mock("bcryptjs", () => ({ compare: vi.fn() }));
vi.mock("@/server/db", () => ({ getDb: vi.fn() }));
vi.mock("@/server/db/models/User", () => ({ User: { findOne: vi.fn() } }));
vi.mock("./rbac", () => ({ getUserRoleKeys: vi.fn(), hasAnyRole: vi.fn() }));

import { compare } from "bcryptjs";

import { User } from "@/server/db/models/User";

import { authorizeAdminCredentials } from "./adminCredentials";
import { getUserRoleKeys, hasAnyRole } from "./rbac";

describe("authorizeAdminCredentials", () => {
  it("returns null for invalid password (security scenario)", async () => {
    (User.findOne as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      id: "u1",
      email: "admin@bluewave.ca",
      passwordHash: "hash",
      status: "active",
    });
    (compare as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce(false);

    const user = await authorizeAdminCredentials("admin@bluewave.ca", "bad");
    expect(user).toBeNull();
  });

  it("returns null when user has no admin/staff role (security scenario)", async () => {
    (User.findOne as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      id: "u2",
      email: "user@bluewave.ca",
      passwordHash: "hash",
      status: "active",
      firstName: "User",
      lastName: "Client",
    });
    (compare as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce(true);
    (getUserRoleKeys as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce(["client"]);
    (hasAnyRole as unknown as ReturnType<typeof vi.fn>).mockReturnValueOnce(false);

    const user = await authorizeAdminCredentials("user@bluewave.ca", "ok");
    expect(user).toBeNull();
  });

  it("returns user for active admin credentials (happy path)", async () => {
    (User.findOne as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      id: "u3",
      email: "admin@bluewave.ca",
      passwordHash: "hash",
      status: "active",
      firstName: "Ada",
      lastName: "Admin",
    });
    (compare as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce(true);
    (getUserRoleKeys as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce(["admin"]);
    (hasAnyRole as unknown as ReturnType<typeof vi.fn>).mockReturnValueOnce(true);

    const user = await authorizeAdminCredentials("admin@bluewave.ca", "valid");
    expect(user).toEqual({
      id: "u3",
      email: "admin@bluewave.ca",
      name: "Ada Admin",
    });
  });
});

