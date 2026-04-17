import crypto from "node:crypto";

import {
  BlobSASPermissions,
  BlobServiceClient,
  SASProtocol,
  StorageSharedKeyCredential,
  generateBlobSASQueryParameters,
} from "@azure/storage-blob";

export type AzureUploadTarget = {
  blobName: string;
  uploadUrl: string;
  publicUrl: string;
  contentType: string;
  expiresAtIso: string;
};

function requireEnv(name: string): string {
  const v = process.env[name]?.trim();
  if (!v) throw new Error(`Missing required environment variable: ${name}`);
  return v;
}

export function getAzurePublicBaseUrl(): string {
  // Example: https://<account>.blob.core.windows.net/<container>
  return requireEnv("AZURE_BLOB_PUBLIC_BASE_URL").replace(/\/+$/, "");
}

export function getAzureContainerName(): string {
  return requireEnv("AZURE_BLOB_CONTAINER");
}

function getAzureAccountName(): string {
  return requireEnv("AZURE_STORAGE_ACCOUNT_NAME");
}

function getAzureAccountKey(): string {
  return requireEnv("AZURE_STORAGE_ACCOUNT_KEY");
}

function getAzureAccountUrl(): string {
  // Example: https://<account>.blob.core.windows.net
  return requireEnv("AZURE_BLOB_ACCOUNT_URL").replace(/\/+$/, "");
}

export function inferFileExtension(contentType: string): string {
  switch (contentType.toLowerCase()) {
    case "image/png":
      return "png";
    case "image/jpeg":
      return "jpg";
    case "image/webp":
      return "webp";
    default:
      return "";
  }
}

export function createAzureUploadTarget(params: {
  folder: "hero" | "ai-avatar";
  contentType: string;
  maxAgeSeconds?: number;
}): AzureUploadTarget {
  const contentType = params.contentType.trim().toLowerCase();
  const ext = inferFileExtension(contentType);
  if (!ext) {
    throw new Error("unsupported_content_type");
  }

  const folder = params.folder;
  const container = getAzureContainerName();
  const publicBaseUrl = getAzurePublicBaseUrl();

  const maxAgeSeconds = params.maxAgeSeconds ?? 10 * 60;
  const now = new Date();
  const startsOn = new Date(now.getTime() - 60_000); // clock skew
  const expiresOn = new Date(now.getTime() + maxAgeSeconds * 1000);

  const key = crypto.randomUUID();
  const blobName = `site-assets/${folder}/${now.toISOString().slice(0, 10)}/${key}.${ext}`;

  const credential = new StorageSharedKeyCredential(getAzureAccountName(), getAzureAccountKey());
  const sas = generateBlobSASQueryParameters(
    {
      containerName: container,
      blobName,
      permissions: BlobSASPermissions.parse("cw"), // create + write
      startsOn,
      expiresOn,
      protocol: SASProtocol.Https,
      contentType,
    },
    credential,
  ).toString();

  const accountUrl = getAzureAccountUrl();
  const uploadUrl = `${accountUrl}/${container}/${encodeURIComponent(blobName).replace(/%2F/g, "/")}?${sas}`;
  const publicUrl = `${publicBaseUrl}/${encodeURIComponent(blobName).replace(/%2F/g, "/")}`;

  return {
    blobName,
    uploadUrl,
    publicUrl,
    contentType,
    expiresAtIso: expiresOn.toISOString(),
  };
}

export function getAzureBlobServiceClient(): BlobServiceClient {
  const accountUrl = getAzureAccountUrl();
  const credential = new StorageSharedKeyCredential(getAzureAccountName(), getAzureAccountKey());
  return new BlobServiceClient(accountUrl, credential);
}

export async function uploadSiteAssetToAzure(params: {
  folder: "hero" | "ai-avatar";
  contentType: string;
  body: Buffer;
}): Promise<{ publicUrl: string; blobName: string }> {
  const contentType = params.contentType.trim().toLowerCase();
  const ext = inferFileExtension(contentType);
  if (!ext) {
    throw new Error("unsupported_content_type");
  }

  const now = new Date();
  const key = crypto.randomUUID();
  const blobName = `site-assets/${params.folder}/${now.toISOString().slice(0, 10)}/${key}.${ext}`;
  const container = getAzureContainerName();
  const blockBlobClient = getAzureBlobServiceClient()
    .getContainerClient(container)
    .getBlockBlobClient(blobName);

  await blockBlobClient.uploadData(params.body, {
    blobHTTPHeaders: { blobContentType: contentType },
  });

  const publicBaseUrl = getAzurePublicBaseUrl();
  const publicUrl = `${publicBaseUrl}/${encodeURIComponent(blobName).replace(/%2F/g, "/")}`;
  return { publicUrl, blobName };
}

