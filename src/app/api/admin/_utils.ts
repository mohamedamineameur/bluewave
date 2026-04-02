import { NextResponse } from "next/server";

import { getAdminSessionUserId } from "@/server/auth/adminSession";
import { getUserRoleKeys, hasAnyRole, type RoleKey } from "@/server/auth/rbac";
import { getDb } from "@/server/db";

export async function requireAdminApi(required: RoleKey[]) {
  getDb();
  const userId = await getAdminSessionUserId();
  if (!userId) {
    return { ok: false as const, response: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }

  const roles = await getUserRoleKeys(userId);
  if (!hasAnyRole(roles, required)) {
    return { ok: false as const, response: NextResponse.json({ error: "forbidden" }, { status: 403 }) };
  }

  return { ok: true as const, userId, roles };
}

