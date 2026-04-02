import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { logAdminAction } from "@/server/audit/adminAudit";
import { NotificationTemplate } from "@/server/db/models/NotificationTemplate";

const UpdateTemplateSchema = z.object({
  id: z.uuid(),
  subjectFr: z.string().max(200).nullable(),
  subjectEn: z.string().max(200).nullable(),
  bodyFr: z.string().min(1).max(10000),
  bodyEn: z.string().min(1).max(10000),
});

export async function GET() {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const items = await NotificationTemplate.findAll({ order: [["key", "ASC"]] });
  return NextResponse.json({
    items: items.map((template) => ({
      id: template.id,
      key: template.key,
      channel: template.channel,
      subjectFr: template.subjectFr,
      subjectEn: template.subjectEn,
      bodyFr: template.bodyFr,
      bodyEn: template.bodyEn,
    })),
  });
}

export async function PATCH(request: Request) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const json = await request.json().catch(() => null);
  const parsed = UpdateTemplateSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const template = await NotificationTemplate.findByPk(parsed.data.id);
  if (!template) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  template.subjectFr = parsed.data.subjectFr;
  template.subjectEn = parsed.data.subjectEn;
  template.bodyFr = parsed.data.bodyFr;
  template.bodyEn = parsed.data.bodyEn;
  await template.save();

  await logAdminAction({
    actorUserId: authz.userId,
    action: "notification_template_updated",
    entityType: "notification_template",
    entityId: template.id,
    payload: { key: template.key },
  });

  return NextResponse.json({ ok: true });
}

