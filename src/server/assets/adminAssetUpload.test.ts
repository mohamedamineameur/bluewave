import { describe, expect, it } from "vitest";

import {
  ADMIN_ASSET_MAX_BYTES,
  parseAdminAssetUploadFormData,
} from "@/server/assets/adminAssetUpload";

describe("parseAdminAssetUploadFormData", () => {
  it("accepts home_hero PNG (happy path)", async () => {
    const fd = new FormData();
    fd.append("purpose", "home_hero");
    fd.append("file", new File([new Uint8Array([137, 80])], "h.png", { type: "image/png" }));

    const out = await parseAdminAssetUploadFormData(fd);
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.folder).toBe("hero");
    expect(out.contentType).toBe("image/png");
    expect(out.body.length).toBe(2);
  });

  it("accepts ai_avatar webp with normalized content type casing", async () => {
    const fd = new FormData();
    fd.append("purpose", "ai_avatar");
    fd.append("file", new File([new Uint8Array([1])], "a.webp", { type: "IMAGE/WEBP" }));

    const out = await parseAdminAssetUploadFormData(fd);
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.folder).toBe("ai-avatar");
    expect(out.contentType).toBe("image/webp");
  });

  it("rejects missing file (validation)", async () => {
    const fd = new FormData();
    fd.append("purpose", "home_hero");

    const out = await parseAdminAssetUploadFormData(fd);
    expect(out).toEqual({ ok: false, error: "validation_failed" });
  });

  it("rejects wrong purpose (validation)", async () => {
    const fd = new FormData();
    fd.append("purpose", "other");
    fd.append("file", new File([new Uint8Array([1])], "a.png", { type: "image/png" }));

    const out = await parseAdminAssetUploadFormData(fd);
    expect(out).toEqual({ ok: false, error: "validation_failed" });
  });

  it("rejects string file field (validation)", async () => {
    const fd = new FormData();
    fd.append("purpose", "home_hero");
    fd.append("file", "not-a-file");

    const out = await parseAdminAssetUploadFormData(fd);
    expect(out).toEqual({ ok: false, error: "validation_failed" });
  });

  it("rejects oversize file", async () => {
    const big = new Uint8Array(ADMIN_ASSET_MAX_BYTES + 1);
    const fd = new FormData();
    fd.append("purpose", "home_hero");
    fd.append("file", new File([big], "big.png", { type: "image/png" }));

    const out = await parseAdminAssetUploadFormData(fd);
    expect(out).toEqual({ ok: false, error: "file_too_large" });
  });

  it("rejects boundary size exactly max+1", async () => {
    const big = new Uint8Array(ADMIN_ASSET_MAX_BYTES + 1);
    const fd = new FormData();
    fd.append("purpose", "ai_avatar");
    fd.append("file", new File([big], "x.jpg", { type: "image/jpeg" }));

    const out = await parseAdminAssetUploadFormData(fd);
    expect(out).toEqual({ ok: false, error: "file_too_large" });
  });

  it("accepts file exactly at max size", async () => {
    const buf = new Uint8Array(ADMIN_ASSET_MAX_BYTES);
    const fd = new FormData();
    fd.append("purpose", "home_hero");
    fd.append("file", new File([buf], "x.png", { type: "image/png" }));

    const out = await parseAdminAssetUploadFormData(fd);
    expect(out.ok).toBe(true);
  });

  it("rejects gif as unsupported content type", async () => {
    const fd = new FormData();
    fd.append("purpose", "home_hero");
    fd.append("file", new File([new Uint8Array([1])], "a.gif", { type: "image/gif" }));

    const out = await parseAdminAssetUploadFormData(fd);
    expect(out).toEqual({ ok: false, error: "unsupported_content_type" });
  });

  it("rejects empty content type", async () => {
    const fd = new FormData();
    fd.append("purpose", "home_hero");
    fd.append("file", new File([new Uint8Array([1])], "a.bin", { type: "" }));

    const out = await parseAdminAssetUploadFormData(fd);
    expect(out).toEqual({ ok: false, error: "unsupported_content_type" });
  });
});
