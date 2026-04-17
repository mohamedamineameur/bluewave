import { describe, expect, it, vi, beforeEach } from "vitest";

import { NextResponse } from "next/server";

const uploadSiteAssetToAzureMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    publicUrl: "https://acct.blob.core.windows.net/c/site-assets/hero/2026-01-01/k.png",
    blobName: "site-assets/hero/2026-01-01/k.png",
  }),
);

vi.mock("@/server/assets/azureBlob", () => ({
  uploadSiteAssetToAzure: uploadSiteAssetToAzureMock,
}));

const requireAdminApiMock = vi.hoisted(() => vi.fn());

vi.mock("@/app/api/admin/_utils", () => ({
  requireAdminApi: requireAdminApiMock,
}));

import { POST } from "./route";

describe("POST /api/admin/assets/upload", () => {
  beforeEach(() => {
    uploadSiteAssetToAzureMock.mockReset();
    uploadSiteAssetToAzureMock.mockResolvedValue({
      publicUrl: "https://acct.blob.core.windows.net/c/site-assets/hero/2026-01-01/k.png",
      blobName: "site-assets/hero/2026-01-01/k.png",
    });

    requireAdminApiMock.mockReset();
    requireAdminApiMock.mockResolvedValue({ ok: true as const, userId: "u1", roles: ["admin"] });
  });

  it("returns 401 when not admin", async () => {
    requireAdminApiMock.mockResolvedValueOnce({
      ok: false as const,
      response: NextResponse.json({ error: "unauthorized" }, { status: 401 }),
    });

    const fd = new FormData();
    fd.append("purpose", "home_hero");
    fd.append("file", new File([new Uint8Array([1])], "a.png", { type: "image/png" }));

    const res = await POST(new Request("http://localhost/api", { method: "POST", body: fd }));
    expect(res.status).toBe(401);
    expect(uploadSiteAssetToAzureMock).not.toHaveBeenCalled();
  });

  it("returns 400 for invalid purpose", async () => {
    const fd = new FormData();
    fd.append("purpose", "x");
    fd.append("file", new File([new Uint8Array([1])], "a.png", { type: "image/png" }));

    const res = await POST(new Request("http://localhost/api", { method: "POST", body: fd }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body).toEqual({ error: "validation_failed" });
    expect(uploadSiteAssetToAzureMock).not.toHaveBeenCalled();
  });

  it("returns 413 for oversized file", async () => {
    const big = new Uint8Array(6 * 1024 * 1024 + 1);
    const fd = new FormData();
    fd.append("purpose", "home_hero");
    fd.append("file", new File([big], "a.png", { type: "image/png" }));

    const res = await POST(new Request("http://localhost/api", { method: "POST", body: fd }));
    expect(res.status).toBe(413);
    expect(uploadSiteAssetToAzureMock).not.toHaveBeenCalled();
  });

  it("uploads and returns publicUrl (happy path)", async () => {
    const fd = new FormData();
    fd.append("purpose", "ai_avatar");
    fd.append("file", new File([new Uint8Array([9, 9])], "z.jpg", { type: "image/jpeg" }));

    const res = await POST(new Request("http://localhost/api", { method: "POST", body: fd }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.publicUrl).toContain("blob.core.windows.net");
    expect(uploadSiteAssetToAzureMock).toHaveBeenCalledWith({
      folder: "ai-avatar",
      contentType: "image/jpeg",
      body: expect.any(Buffer),
    });
    const call = uploadSiteAssetToAzureMock.mock.calls[0][0];
    expect(call.body.equals(Buffer.from([9, 9]))).toBe(true);
  });

  it("returns 500 when Azure upload throws", async () => {
    uploadSiteAssetToAzureMock.mockRejectedValueOnce(new Error("network_down"));

    const fd = new FormData();
    fd.append("purpose", "home_hero");
    fd.append("file", new File([new Uint8Array([1])], "a.png", { type: "image/png" }));

    const res = await POST(new Request("http://localhost/api", { method: "POST", body: fd }));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body).toEqual({ error: "server_error" });
  });

  it("returns 400 when Azure rejects unsupported_content_type", async () => {
    uploadSiteAssetToAzureMock.mockRejectedValueOnce(new Error("unsupported_content_type"));

    const fd = new FormData();
    fd.append("purpose", "home_hero");
    fd.append("file", new File([new Uint8Array([1])], "a.png", { type: "image/png" }));

    const res = await POST(new Request("http://localhost/api", { method: "POST", body: fd }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body).toEqual({ error: "unsupported_content_type" });
  });
});
