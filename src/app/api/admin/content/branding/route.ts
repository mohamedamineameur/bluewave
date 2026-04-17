import { NextResponse } from "next/server";
import { Op } from "sequelize";
import { z } from "zod";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { logAdminAction } from "@/server/audit/adminAudit";
import { SiteSetting } from "@/server/db/models/SiteSetting";

const HexOrEmpty = z.union([z.literal(""), z.string().regex(/^#[0-9a-fA-F]{6}$/)]);

const BrandingSchema = z.object({
  themePrimary: HexOrEmpty,
  themeBackground: HexOrEmpty,
  themeSurface: HexOrEmpty,
  themeForeground: HexOrEmpty,
  homeHeroTitleFr: z.string().max(400),
  homeHeroTitleEn: z.string().max(400),
  homeHeroSubtitleFr: z.string().max(4000),
  homeHeroSubtitleEn: z.string().max(4000),
  homeHeroImagePath: z.string().max(240),
});

function safeImagePath(raw: string): string {
  const t = raw.trim();
  if (t === "") return "";
  if (t.includes("..")) return "";
  // Legacy accepts local public paths. We also accept HTTPS URLs for Azure Blob public assets.
  if (t.startsWith("/")) {
    if (!/^\/[a-zA-Z0-9/_\-.]+$/.test(t)) return "";
    return t;
  }
  if (/^https:\/\/[a-zA-Z0-9.\-]+\/[a-zA-Z0-9/_\-.%]+$/.test(t)) {
    return t;
  }
  return "";
}

export async function GET() {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const rows = await SiteSetting.findAll({ where: { key: { [Op.in]: ["theme.tokens", "home.hero"] } } });
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const theme = (map.get("theme.tokens") as Record<string, string> | undefined) ?? {};
  const home = (map.get("home.hero") as Record<string, string> | undefined) ?? {};

  return NextResponse.json({
    themePrimary: theme.primary ?? "",
    themeBackground: theme.background ?? "",
    themeSurface: theme.surface ?? "",
    themeForeground: theme.foreground ?? "",
    homeHeroTitleFr: home.titleFr ?? "",
    homeHeroTitleEn: home.titleEn ?? "",
    homeHeroSubtitleFr: home.subtitleFr ?? "",
    homeHeroSubtitleEn: home.subtitleEn ?? "",
    homeHeroImagePath: home.imagePath ?? "",
  });
}

export async function PUT(request: Request) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const json = await request.json().catch(() => null);
  const parsed = BrandingSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const imagePath = safeImagePath(parsed.data.homeHeroImagePath);
  if (parsed.data.homeHeroImagePath.trim() !== "" && imagePath === "") {
    return NextResponse.json({ error: "invalid_image_path" }, { status: 400 });
  }

  const themeValue: Record<string, string> = {};
  if (parsed.data.themePrimary) themeValue.primary = parsed.data.themePrimary;
  if (parsed.data.themeBackground) themeValue.background = parsed.data.themeBackground;
  if (parsed.data.themeSurface) themeValue.surface = parsed.data.themeSurface;
  if (parsed.data.themeForeground) themeValue.foreground = parsed.data.themeForeground;

  const homeValue: Record<string, string> = {};
  if (parsed.data.homeHeroTitleFr.trim()) homeValue.titleFr = parsed.data.homeHeroTitleFr.trim();
  if (parsed.data.homeHeroTitleEn.trim()) homeValue.titleEn = parsed.data.homeHeroTitleEn.trim();
  if (parsed.data.homeHeroSubtitleFr.trim()) homeValue.subtitleFr = parsed.data.homeHeroSubtitleFr.trim();
  if (parsed.data.homeHeroSubtitleEn.trim()) homeValue.subtitleEn = parsed.data.homeHeroSubtitleEn.trim();
  if (imagePath) homeValue.imagePath = imagePath;

  const pairs: Array<{ key: string; value: Record<string, unknown> }> = [
    { key: "theme.tokens", value: themeValue },
    { key: "home.hero", value: homeValue },
  ];

  for (const pair of pairs) {
    const [row] = await SiteSetting.findOrCreate({
      where: { key: pair.key },
      defaults: pair,
    });
    row.value = pair.value;
    await row.save();
  }

  await logAdminAction({
    actorUserId: authz.userId,
    action: "branding_updated",
    entityType: "site_settings",
    payload: { themeKeys: Object.keys(themeValue), homeKeys: Object.keys(homeValue) },
  });

  return NextResponse.json({ ok: true });
}
