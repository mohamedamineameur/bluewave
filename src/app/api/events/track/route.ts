import { NextResponse } from "next/server";
import { z } from "zod";

import { getDb } from "@/server/db";
import { AdminAuditLog } from "@/server/db/models/AdminAuditLog";

const TrackSchema = z.object({
  event: z.string().min(1).max(120),
  locale: z.string().min(2).max(10).optional(),
  path: z.string().min(1).max(500).optional(),
  meta: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).optional(),
});

export async function POST(request: Request) {
  const json = await request.json().catch(() => null);
  const parsed = TrackSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  getDb();
  await AdminAuditLog.create({
    actorUserId: "00000000-0000-0000-0000-000000000000",
    action: `public_event:${parsed.data.event}`,
    entityType: "public_event",
    entityId: null,
    payload: {
      locale: parsed.data.locale ?? null,
      path: parsed.data.path ?? null,
      meta: parsed.data.meta ?? {},
    },
  });

  return NextResponse.json({ ok: true });
}

