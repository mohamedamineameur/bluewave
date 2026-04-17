import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { logAdminAction } from "@/server/audit/adminAudit";
import { rollbackToVersion } from "@/server/siteConfig/siteConfigService";

const ParamsSchema = z.object({ id: z.uuid() });
const BodySchema = z.object({ note: z.string().min(1).max(240).optional() });

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const params = ParamsSchema.safeParse(await ctx.params);
  if (!params.success) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const json = await request.json().catch(() => null);
  const body = BodySchema.safeParse(json ?? {});
  if (!body.success) return NextResponse.json({ error: "validation_failed" }, { status: 400 });

  const rolled = await rollbackToVersion({ versionId: params.data.id, actorUserId: authz.userId, note: body.data.note });

  await logAdminAction({
    actorUserId: authz.userId,
    action: "site_config_rolled_back",
    entityType: "site_config",
    entityId: params.data.id,
    payload: { publishedVersionId: rolled.publishedVersionId },
  });

  return NextResponse.json({ ok: true, publishedVersionId: rolled.publishedVersionId });
}

