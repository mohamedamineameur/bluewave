import { describe, expect, it, vi, beforeEach } from "vitest";

const { requireAdminApiMock, createAzureUploadTargetMock } = vi.hoisted(() => {
  const requireAdminApiMock = vi.fn();
  const createAzureUploadTargetMock = vi.fn();
  return { requireAdminApiMock, createAzureUploadTargetMock };
});

vi.mock("@/app/api/admin/_utils", () => ({
  requireAdminApi: requireAdminApiMock,
}));

vi.mock("@/server/assets/azureBlob", () => ({
  createAzureUploadTarget: createAzureUploadTargetMock,
}));

import { POST } from "./route";

function req(body: unknown): Request {
  return new Request("http://localhost/api/admin/assets/upload-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("/api/admin/assets/upload-url", () => {
  beforeEach(() => {
    requireAdminApiMock.mockReset();
    createAzureUploadTargetMock.mockReset();
  });

  it("returns 401 when unauthorized (security)", async () => {
    requireAdminApiMock.mockResolvedValueOnce({
      ok: false,
      response: new Response(JSON.stringify({ error: "unauthorized" }), { status: 401 }),
    });
    const res = await POST(req({ purpose: "home_hero", contentType: "image/png" }));
    expect(res.status).toBe(401);
  });

  it("returns 400 on validation failure", async () => {
    requireAdminApiMock.mockResolvedValueOnce({ ok: true, userId: "u1", roles: ["admin"] });
    const res = await POST(req({ purpose: "bad", contentType: "image/png" }));
    expect(res.status).toBe(400);
  });

  it("returns sas target (happy path)", async () => {
    requireAdminApiMock.mockResolvedValueOnce({ ok: true, userId: "u1", roles: ["admin"] });
    createAzureUploadTargetMock.mockReturnValueOnce({
      blobName: "site-assets/hero/x.png",
      uploadUrl: "https://u",
      publicUrl: "https://p",
      contentType: "image/png",
      expiresAtIso: new Date().toISOString(),
    });
    const res = await POST(req({ purpose: "home_hero", contentType: "image/png" }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.uploadUrl).toBe("https://u");
    expect(json.publicUrl).toBe("https://p");
  });

  it("maps unsupported content type to 400", async () => {
    requireAdminApiMock.mockResolvedValueOnce({ ok: true, userId: "u1", roles: ["admin"] });
    createAzureUploadTargetMock.mockImplementationOnce(() => {
      throw new Error("unsupported_content_type");
    });
    const res = await POST(req({ purpose: "ai_avatar", contentType: "image/webp" }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe("unsupported_content_type");
  });
});

