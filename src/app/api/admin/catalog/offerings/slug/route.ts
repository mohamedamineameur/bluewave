import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { suggestOfferingSlugAi } from "@/server/catalog/offeringSlugAi";

const BodySchema = z.object({
  titleFr: z.string().max(180).optional().default(""),
  titleEn: z.string().max(180).optional().default(""),
});

export async function POST(request: Request) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const json = await request.json().catch(() => null);
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "validation_failed" }, { status: 400 });

  const out = await suggestOfferingSlugAi({
    titleFr: parsed.data.titleFr,
    titleEn: parsed.data.titleEn,
    reservedByUserId: authz.userId,
  });
  if (!out.ok) {
    const status = out.error === "policy_reject" ? 400 : out.error === "ai_unavailable" ? 503 : 422;
    return NextResponse.json({ error: out.error }, { status });
  }

  return NextResponse.json({ ok: true, slug: out.slug, model: out.model });
}

