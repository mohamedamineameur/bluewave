import { NextResponse } from "next/server";

import { requireAdminApi } from "@/app/api/admin/_utils";
import { parseAdminAssetUploadFormData } from "@/server/assets/adminAssetUpload";
import { uploadSiteAssetToAzure } from "@/server/assets/azureBlob";

export async function POST(request: Request) {
  const authz = await requireAdminApi(["admin"]);
  if (!authz.ok) return authz.response;

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const parsed = await parseAdminAssetUploadFormData(formData);
  if (!parsed.ok) {
    const status =
      parsed.error === "file_too_large" ? 413 : parsed.error === "unsupported_content_type" ? 400 : 400;
    return NextResponse.json({ error: parsed.error }, { status });
  }

  try {
    const { publicUrl, blobName } = await uploadSiteAssetToAzure({
      folder: parsed.folder,
      contentType: parsed.contentType,
      body: parsed.body,
    });
    return NextResponse.json({ ok: true, publicUrl, blobName });
  } catch (e) {
    const code = e instanceof Error ? e.message : "unknown";
    if (code === "unsupported_content_type") {
      return NextResponse.json({ error: "unsupported_content_type" }, { status: 400 });
    }
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
