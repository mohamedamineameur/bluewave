import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { createAzureUploadTarget } from "@/server/assets/azureBlob";

const BodySchema = z.object({
  purpose: z.enum(["home_hero", "ai_avatar"]),
  contentType: z.enum(["image/png", "image/jpeg", "image/webp"]),
});

export async function POST(request: Request) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const json = await request.json().catch(() => null);
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "validation_failed" }, { status: 400 });

  try {
    const folder = parsed.data.purpose === "home_hero" ? "hero" : "ai-avatar";
    const target = createAzureUploadTarget({ folder, contentType: parsed.data.contentType });
    return NextResponse.json({ ok: true, ...target });
  } catch (e) {
    const code = e instanceof Error ? e.message : "unknown";
    if (code === "unsupported_content_type") {
      return NextResponse.json({ error: "unsupported_content_type" }, { status: 400 });
    }
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}

