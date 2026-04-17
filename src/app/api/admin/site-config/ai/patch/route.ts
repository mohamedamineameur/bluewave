import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { getDraftSiteConfig } from "@/server/siteConfig/siteConfigService";
import { generateAndApplyAiPatch } from "@/server/siteConfig/siteConfigAiPatch";

const BodySchema = z.object({
  instruction: z.string().min(3).max(3000),
});

export async function POST(request: Request) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const json = await request.json().catch(() => null);
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "validation_failed" }, { status: 400 });

  const { config: baseConfig } = await getDraftSiteConfig();
  const outcome = await generateAndApplyAiPatch({ instruction: parsed.data.instruction, baseConfig });
  if (!outcome.ok) {
    const status = outcome.error === "policy_reject" ? 400 : 422;
    return NextResponse.json({ error: outcome.error }, { status });
  }

  return NextResponse.json({
    ok: true,
    model: outcome.model,
    patch: outcome.patch,
    nextConfig: outcome.nextConfig,
  });
}

