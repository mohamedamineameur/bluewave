import { getDb } from "@/server/db";
import { Role } from "@/server/db/models/Role";
import { User } from "@/server/db/models/User";

export type RoleKey = "admin" | "staff" | "client";

export async function getUserRoleKeys(userId: string): Promise<RoleKey[]> {
  getDb();
  const user = await User.findByPk(userId, { include: [{ model: Role, as: "roles" }] });
  if (!user) return [];
  const roles = (user as unknown as { roles?: Array<{ key: RoleKey }> }).roles ?? [];
  return roles.map((r) => r.key);
}

export function hasAnyRole(userRoleKeys: RoleKey[], required: RoleKey[]): boolean {
  return required.some((r) => userRoleKeys.includes(r));
}

