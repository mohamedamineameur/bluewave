export const ADMIN_ASSET_MAX_BYTES = 6 * 1024 * 1024;

export const ADMIN_ASSET_CONTENT_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

export type AdminAssetPurpose = "home_hero" | "ai_avatar";

export type AdminAssetUploadParseOk = {
  ok: true;
  purpose: AdminAssetPurpose;
  folder: "hero" | "ai-avatar";
  contentType: string;
  body: Buffer;
};

export type AdminAssetUploadParseErr = {
  ok: false;
  error: "validation_failed" | "file_too_large" | "unsupported_content_type";
};

export type AdminAssetUploadParseResult = AdminAssetUploadParseOk | AdminAssetUploadParseErr;

function isAllowedContentType(raw: string): raw is (typeof ADMIN_ASSET_CONTENT_TYPES)[number] {
  return (ADMIN_ASSET_CONTENT_TYPES as readonly string[]).includes(raw);
}

export async function parseAdminAssetUploadFormData(
  formData: FormData,
): Promise<AdminAssetUploadParseResult> {
  const purposeRaw = formData.get("purpose");
  if (purposeRaw !== "home_hero" && purposeRaw !== "ai_avatar") {
    return { ok: false, error: "validation_failed" };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { ok: false, error: "validation_failed" };
  }

  if (file.size > ADMIN_ASSET_MAX_BYTES) {
    return { ok: false, error: "file_too_large" };
  }

  const contentType = file.type.trim().toLowerCase();
  if (!isAllowedContentType(contentType)) {
    return { ok: false, error: "unsupported_content_type" };
  }

  const body = Buffer.from(await file.arrayBuffer());
  const folder = purposeRaw === "home_hero" ? "hero" : "ai-avatar";

  return {
    ok: true,
    purpose: purposeRaw,
    folder,
    contentType,
    body,
  };
}
