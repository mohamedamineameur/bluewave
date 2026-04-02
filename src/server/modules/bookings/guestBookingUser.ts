import { ensureCoreRoles, assignRoleToUser } from "@/server/auth/roles";
import { User } from "@/server/db/models/User";

export type GuestBookingContact = {
  email: string;
  phone?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  locale?: "fr" | "en";
};

export type ResolveGuestUserResult =
  | { ok: true; userId: string }
  | { ok: false; error: "guest_contact_required" };

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function resolveUserIdForBooking(
  sessionUserId: string | undefined,
  guest: GuestBookingContact | undefined,
): Promise<ResolveGuestUserResult> {
  if (sessionUserId) {
    return { ok: true, userId: sessionUserId };
  }

  const rawEmail = guest?.email?.trim();
  if (!rawEmail) {
    return { ok: false, error: "guest_contact_required" };
  }

  await ensureCoreRoles();

  const email = normalizeEmail(rawEmail);
  const [user, created] = await User.findOrCreate({
    where: { email },
    defaults: {
      email,
      firstName: guest?.firstName?.trim() || null,
      lastName: guest?.lastName?.trim() || null,
      phone: guest?.phone?.trim() || null,
      locale: guest?.locale === "en" ? "en" : "fr",
      status: "active",
      passwordHash: null,
    },
  });

  if (!created) {
    if (guest?.phone?.trim() && !user.phone) {
      user.phone = guest.phone.trim();
      await user.save();
    }
    if (guest?.firstName?.trim() && !user.firstName) {
      user.firstName = guest.firstName.trim();
      await user.save();
    }
    if (guest?.lastName?.trim() && !user.lastName) {
      user.lastName = guest.lastName.trim();
      await user.save();
    }
  }

  await assignRoleToUser(user.id, "client");
  return { ok: true, userId: user.id };
}
