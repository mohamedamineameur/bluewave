import { NextResponse } from "next/server";

import { getDb } from "@/server/db";
import { ServiceOffering } from "@/server/db/models/ServiceOffering";

export async function GET() {
  getDb();
  const rows = await ServiceOffering.findAll({
    where: { isActive: true },
    order: [["createdAt", "ASC"]],
    limit: 100,
  });

  return NextResponse.json({
    items: rows.map((o) => ({
      id: o.id,
      slug: o.slug,
      title: o.titleFr,
      durationMin: o.baseDurationMin,
      priceCents: o.basePriceCents,
    })),
  });
}

