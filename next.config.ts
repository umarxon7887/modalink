import type { NextConfig } from "next";

/**
 * Two build targets from one codebase (docs/pages-split-plan.md):
 * - default: full app + API (`next build && next start`)
 * - BUILD_TARGET=pages: static frontend for GitHub Pages (`npm run build:pages` → out/).
 *   pageExtensions ["tsx"] drops every route.ts handler and proxy.ts from that build,
 *   so only pages/layouts (all .tsx) are exported; data comes from NEXT_PUBLIC_API_URL.
 */
const pages = process.env.BUILD_TARGET === "pages";
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");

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
  ...(pages
    ? {
        output: "export" as const,
        pageExtensions: ["tsx"],
        trailingSlash: true,
        images: { unoptimized: true },
        ...(basePath ? { basePath } : {}),
      }
    : {}),
};

export default nextConfig;
