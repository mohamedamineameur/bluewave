import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { logAdminAction } from "@/server/audit/adminAudit";
import { SiteSetting } from "@/server/db/models/SiteSetting";

const SiteSettingsSchema = z.object({
  phone: z.string().min(3).max(30),
  email: z.email().max(320),
  addresses: z.array(z.object({ label: z.string().max(120), line1: z.string().max(240) })).max(20),
  footerBottomFr: z.string().max(240),
  footerBottomEn: z.string().max(240),
});

export async function GET() {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const rows = await SiteSetting.findAll();
  const map = new Map(rows.map((row) => [row.key, row.value]));
  return NextResponse.json({
    phone: (map.get("contact.phone") as { value?: string } | undefined)?.value ?? "",
    email: (map.get("contact.email") as { value?: string } | undefined)?.value ?? "",
    addresses: (map.get("contact.addresses") as { items?: Array<{ label: string; line1: string }> } | undefined)
      ?.items ?? [{ label: "Gatineau", line1: "Gatineau, QC" }],
    footerBottomFr:
      (map.get("footer.bottomText") as { fr?: string; en?: string } | undefined)?.fr ?? "Gatineau · Ottawa",
    footerBottomEn:
      (map.get("footer.bottomText") as { fr?: string; en?: string } | undefined)?.en ?? "Gatineau · Ottawa",
  });
}

export async function PUT(request: Request) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const json = await request.json().catch(() => null);
  const parsed = SiteSettingsSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const pairs: Array<{ key: string; value: Record<string, unknown> }> = [
    { key: "contact.phone", value: { value: parsed.data.phone } },
    { key: "contact.email", value: { value: parsed.data.email } },
    { key: "contact.addresses", value: { items: parsed.data.addresses } },
    { key: "footer.bottomText", value: { fr: parsed.data.footerBottomFr, en: parsed.data.footerBottomEn } },
  ];

  for (const pair of pairs) {
    const [row] = await SiteSetting.findOrCreate({ where: { key: pair.key }, defaults: pair });
    row.value = pair.value;
    await row.save();
  }

  await logAdminAction({
    actorUserId: authz.userId,
    action: "site_settings_updated",
    entityType: "site_settings",
    payload: parsed.data as Record<string, unknown>,
  });

  return NextResponse.json({ ok: true });
}

