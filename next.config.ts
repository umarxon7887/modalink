import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // e2e builds into a separate folder so they never overwrite the dev build
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Almost every screen is per-user and dynamic; the classic dynamic model is simpler for the MVP.
  // See docs/decisions.md #9.
  cacheComponents: false,
  partialPrefetching: false,
  serverExternalPackages: ["sharp", "@react-pdf/renderer"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
