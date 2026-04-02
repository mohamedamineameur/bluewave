import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/roles", () => ({
  ensureCoreRoles: vi.fn().mockResolvedValue(undefined),
  assignRoleToUser: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/server/db/models/User", () => ({
  User: {
    findOrCreate: vi.fn(),
  },
}));

import { assignRoleToUser, ensureCoreRoles } from "@/server/auth/roles";
import { User } from "@/server/db/models/User";

import { resolveUserIdForBooking } from "./guestBookingUser";

describe("resolveUserIdForBooking", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns session user id when provided", async () => {
    const res = await resolveUserIdForBooking("u-session", undefined);
    expect(res).toEqual({ ok: true, userId: "u-session" });
    expect(ensureCoreRoles).not.toHaveBeenCalled();
  });

  it("rejects when no session and no guest email", async () => {
    const res = await resolveUserIdForBooking(undefined, { email: "" });
    expect(res).toEqual({ ok: false, error: "guest_contact_required" });
  });

  it("creates guest user and assigns client role", async () => {
    const fakeUser = { id: "u-new", phone: null, firstName: null, lastName: null, save: vi.fn() };
    (User.findOrCreate as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce([fakeUser, true]);

    const res = await resolveUserIdForBooking(undefined, {
      email: "  Guest@Example.COM ",
      phone: " 555 ",
      locale: "en",
    });

    expect(res).toEqual({ ok: true, userId: "u-new" });
    expect(User.findOrCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { email: "guest@example.com" },
        defaults: expect.objectContaining({
          email: "guest@example.com",
          phone: "555",
          locale: "en",
        }),
      }),
    );
    expect(assignRoleToUser).toHaveBeenCalledWith("u-new", "client");
  });
});
