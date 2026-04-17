import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { logAdminAction } from "@/server/audit/adminAudit";
import { updateDraftConfig } from "@/server/siteConfig/siteConfigService";
import { SiteConfigSchema } from "@/server/siteConfig/siteConfigSchema";

const ParamsSchema = z.object({ id: z.uuid() });

export async function PUT(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const params = ParamsSchema.safeParse(await ctx.params);
  if (!params.success) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const json = await request.json().catch(() => null);
  const parsed = SiteConfigSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "validation_failed" }, { status: 400 });

  try {
    await updateDraftConfig({ draftVersionId: params.data.id, config: parsed.data, actorUserId: authz.userId });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "not_a_draft" || msg === "draft_not_current") {
      return NextResponse.json({ error: msg }, { status: 409 });
    }
    throw err;
  }

  await logAdminAction({
    actorUserId: authz.userId,
    action: "site_config_draft_updated",
    entityType: "site_config",
    entityId: params.data.id,
    payload: { schemaVersion: parsed.data.schemaVersion },
  });

  return NextResponse.json({ ok: true });
}

