import { Role } from "@/server/db/models/Role";
import { UserRole } from "@/server/db/models/UserRole";

import type { RoleKey } from "./rbac";

export async function ensureRole(key: RoleKey) {
  const [role] = await Role.findOrCreate({ where: { key }, defaults: { key } });
  return role;
}

export async function ensureCoreRoles() {
  await ensureRole("admin");
  await ensureRole("staff");
  await ensureRole("client");
}

export async function assignRoleToUser(userId: string, roleKey: RoleKey) {
  const role = await ensureRole(roleKey);
  await UserRole.findOrCreate({ where: { userId, roleId: role.id }, defaults: { userId, roleId: role.id } });
}

