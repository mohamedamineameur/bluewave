import { AdminAuditLog } from "@/server/db/models/AdminAuditLog";

export async function logAdminAction(params: {
  actorUserId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  payload?: Record<string, unknown>;
}) {
  await AdminAuditLog.create({
    actorUserId: params.actorUserId,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId ?? null,
    payload: params.payload ?? {},
  });
}

