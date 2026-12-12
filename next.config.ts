import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Almost every screen is per-user and dynamic; the classic dynamic model is simpler for the MVP.
  // See docs/decisions.md #9.
  cacheComponents: false,
  partialPrefetching: false,
  serverExternalPackages: ["sharp"],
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
