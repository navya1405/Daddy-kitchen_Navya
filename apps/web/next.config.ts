import path from "node:path";
import type { NextConfig } from "next";

const configuredCdnHostname = process.env.CDN_BASE_URL
  ? new URL(process.env.CDN_BASE_URL).hostname
  : undefined;

const allowedImageHostnames = Array.from(
  new Set([
    "images.unsplash.com",
    "d2k9cbf308fahx.cloudfront.net",
    configuredCdnHostname,
  ].filter((hostname): hostname is string => Boolean(hostname))),
);

const nextConfig: NextConfig = {
  transpilePackages: ["@repo/config", "@repo/db", "@repo/shared"],
  serverExternalPackages: ["@prisma/client", "@prisma/adapter-pg", "pg"],
  outputFileTracingRoot: path.join(import.meta.dirname, "../../"),
  images: {
    // Serve modern formats and let Next resize per-viewport. Cuts the
    // unoptimised image payload Lighthouse flags on the homepage.
    formats: ["image/avif", "image/webp"],
    remotePatterns: allowedImageHostnames.map((hostname) => ({
      protocol: "https",
      hostname,
    })),
  },
  experimental: {
    // Inline stylesheet <link>s as <style> in the document head so the
    // initial render isn't blocked on separate CSS round-trips (prod only).
    inlineCss: true,
  },
};

export default nextConfig;
