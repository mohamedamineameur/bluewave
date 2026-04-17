import { NextResponse } from "next/server";

import { getPublishedSiteConfig } from "@/server/siteConfig/siteConfigService";

export async function GET() {
  const { config, versionId } = await getPublishedSiteConfig();
  return NextResponse.json(
    { versionId, config },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

