import { NextResponse } from "next/server";

import { clearAdminSessionCookie, getAdminSessionUserId } from "@/server/auth/adminSession";
import { logAdminAction } from "@/server/audit/adminAudit";
import { getDb } from "@/server/db";

export async function POST() {
  getDb();
  const userId = await getAdminSessionUserId();
  if (userId) {
    await logAdminAction({
      actorUserId: userId,
      action: "admin_logout",
      entityType: "session",
      payload: {},
    });
  }
  await clearAdminSessionCookie();
  return NextResponse.json({ ok: true });
}

