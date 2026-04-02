import { NextResponse } from "next/server";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { logAdminAction } from "@/server/audit/adminAudit";
import { runDueNotificationJobs } from "@/server/notifications/notificationService";

export async function POST() {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const res = await runDueNotificationJobs();
  await logAdminAction({
    actorUserId: authz.userId,
    action: "notifications_worker_run",
    entityType: "notification_job",
    payload: res as Record<string, unknown>,
  });
  return NextResponse.json(res);
}

