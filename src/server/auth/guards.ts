import { redirect } from "next/navigation";

import { getAdminSessionUserId } from "./adminSession";
import { auth } from "./auth";
import { getUserRoleKeys, hasAnyRole, type RoleKey } from "./rbac";

export async function requireUser(locale: string) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/${locale}/signin`);
  }
  return session.user;
}

export async function requireRole(locale: string, required: RoleKey[]) {
  const isAdminContext = required.includes("admin") || required.includes("staff");

  if (isAdminContext) {
    const adminUserId = await getAdminSessionUserId();
    if (!adminUserId) {
      redirect(`/${locale}/admin/signin`);
    }

    const adminRoles = await getUserRoleKeys(adminUserId);
    if (!hasAnyRole(adminRoles, required)) {
      redirect(`/${locale}`);
    }

    return { user: { id: adminUserId }, roles: adminRoles };
  }

  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/${locale}/signin`);
  }

  const user = session.user;
  const roles = await getUserRoleKeys(user.id);
  if (!hasAnyRole(roles, required)) {
    redirect(`/${locale}`);
  }
  return { user, roles };
}

