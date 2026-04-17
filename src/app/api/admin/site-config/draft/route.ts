import { NextResponse } from "next/server";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { getDraftSiteConfig } from "@/server/siteConfig/siteConfigService";

export async function GET() {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const { config, versionId } = await getDraftSiteConfig();
  return NextResponse.json({ versionId, config });
}

