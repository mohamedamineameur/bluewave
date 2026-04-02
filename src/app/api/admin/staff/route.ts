import { NextResponse } from "next/server";
import { Op } from "sequelize";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { Role } from "@/server/db/models/Role";
import { User } from "@/server/db/models/User";

export async function GET() {
  const authz = await requireAdminApi(["admin", "staff"]);
  if (!authz.ok) return authz.response;

  const roles = await Role.findAll({ where: { key: { [Op.in]: ["staff", "admin"] } } });
  const roleIds = roles.map((r) => r.id);
  const users = await User.findAll({
    include: [{ model: Role, as: "roles", where: { id: { [Op.in]: roleIds } } }],
    order: [["createdAt", "ASC"]],
    limit: 200,
  });

  return NextResponse.json({
    items: users.map((user) => ({
      id: user.id,
      email: user.email,
      fullName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
    })),
  });
}

