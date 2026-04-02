import { compare } from "bcryptjs";

import { getDb } from "@/server/db";
import { User } from "@/server/db/models/User";

import { getUserRoleKeys, hasAnyRole } from "./rbac";

export async function authorizeAdminCredentials(email: string, password: string) {
  getDb();

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) return null;

  const user = await User.findOne({ where: { email: normalizedEmail } });
  if (!user || !user.passwordHash || user.status !== "active") {
    return null;
  }

  const isValidPassword = await compare(password, user.passwordHash);
  if (!isValidPassword) return null;

  const roleKeys = await getUserRoleKeys(user.id);
  if (!hasAnyRole(roleKeys, ["admin", "staff"])) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    name: [user.firstName, user.lastName].filter(Boolean).join(" ") || null,
  };
}

