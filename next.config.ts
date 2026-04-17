import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

function azureBlobImageRemotePattern(): {
  protocol: "https";
  hostname: string;
  pathname: string;
} | null {
  const base = process.env.AZURE_BLOB_PUBLIC_BASE_URL?.trim();
  if (!base) return null;
  try {
    const u = new URL(base);
    if (u.protocol !== "https:") return null;
    return {
      protocol: "https",
      hostname: u.hostname,
      pathname: "/**",
    };
  } catch {
    return null;
  }
}

const azurePattern = azureBlobImageRemotePattern();

const nextConfig: NextConfig = {
  serverExternalPackages: ["sequelize", "pg", "pg-hstore"],
  ...(azurePattern ? { images: { remotePatterns: [azurePattern] } } : {}),
};

export default withNextIntl(nextConfig);
