import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { logAdminAction } from "@/server/audit/adminAudit";
import { publishVersion } from "@/server/siteConfig/siteConfigService";

const ParamsSchema = z.object({ id: z.uuid() });

export async function POST(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const params = ParamsSchema.safeParse(await ctx.params);
  if (!params.success) return NextResponse.json({ error: "not_found" }, { status: 404 });

  await publishVersion({ versionId: params.data.id, actorUserId: authz.userId });

  await logAdminAction({
    actorUserId: authz.userId,
    action: "site_config_published",
    entityType: "site_config",
    entityId: params.data.id,
  });

  return NextResponse.json({ ok: true });
}

