import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@repo/config", "@repo/db", "@repo/shared"],
  serverExternalPackages: ["@prisma/client", "@prisma/adapter-pg", "pg"],
  outputFileTracingRoot: path.join(import.meta.dirname, "../../"),
  images: {
    // Serve modern formats and let Next resize per-viewport. Cuts the
    // unoptimised image payload Lighthouse flags on the homepage.
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "d2k9cbf308fahx.cloudfront.net" },
    ],
  },
  experimental: {
    // Inline stylesheet <link>s as <style> in the document head so the
    // initial render isn't blocked on separate CSS round-trips (prod only).
    inlineCss: true,
  },
};

export default nextConfig;
