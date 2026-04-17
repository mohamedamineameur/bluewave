import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { logAdminAction } from "@/server/audit/adminAudit";
import { createDraftFromPublished, listSiteConfigVersions } from "@/server/siteConfig/siteConfigService";

const CreateDraftSchema = z.object({
  note: z.string().min(1).max(240),
});

export async function GET(request: Request) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const url = new URL(request.url);
  const limit = Number(url.searchParams.get("limit") ?? "50");

  const versions = await listSiteConfigVersions({ limit: Number.isFinite(limit) ? limit : 50 });
  return NextResponse.json({ versions });
}

export async function POST(request: Request) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const json = await request.json().catch(() => null);
  const parsed = CreateDraftSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "validation_failed" }, { status: 400 });

  const created = await createDraftFromPublished({ note: parsed.data.note, actorUserId: authz.userId });

  await logAdminAction({
    actorUserId: authz.userId,
    action: "site_config_draft_created",
    entityType: "site_config",
    entityId: created.draftVersionId,
    payload: { versionNumber: created.versionNumber, note: parsed.data.note },
  });

  return NextResponse.json({ ok: true, ...created });
}

