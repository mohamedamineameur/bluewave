import { NextResponse } from "next/server";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { ServiceCategory } from "@/server/db/models/ServiceCategory";

export async function GET() {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const rows = await ServiceCategory.findAll({ order: [["createdAt", "ASC"]], limit: 50 });
  return NextResponse.json({
    items: rows.map((row) => ({
      id: row.id,
      key: row.key,
      titleFr: row.titleFr,
      titleEn: row.titleEn,
    })),
  });
}

