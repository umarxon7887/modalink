/**
 * Client-side access to the API. The same code serves two deployments (docs/pages-split-plan.md):
 * - full app (`next start`): NEXT_PUBLIC_API_URL is empty → same-origin `/api/...`
 * - static frontend (GitHub Pages): NEXT_PUBLIC_API_URL = https://api.example.com → cross-origin + Bearer token
 */
import { supabaseEnabled } from "@/lib/supabase/env";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");
export const STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";

const TOKEN_KEY = "ml_token";

/** Local/DEMO-mode session token (HMAC-signed by the server). Supabase mode uses the Supabase session instead. */
/** Only used cross-origin (API_URL set): same-origin, the httpOnly session cookie is enough and safer. */
export const localToken = {
  get: () => (typeof window === "undefined" || !API_URL ? null : window.localStorage.getItem(TOKEN_KEY)),
  set: (t: string) => {
    if (API_URL) window.localStorage.setItem(TOKEN_KEY, t);
  },
  clear: () => window.localStorage.removeItem(TOKEN_KEY),
};

async function bearer(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  if (supabaseEnabled()) {
    const { createClient } = await import("@/lib/supabase/client");
    const { data } = await createClient().auth.getSession();
    return data.session?.access_token ?? null;
  }
  return localToken.get();
}

/** Absolute URL of an API path ("/api/..."). */
export const apiUrl = (path: string) => `${API_URL}${path}`;

/** URL of a file in public/ or an app path used outside next/link (honours the GitHub Pages base path). */
export const assetUrl = (path: string) => (path.startsWith("/") ? `${BASE_PATH}${path}` : path);

/**
 * Root-relative media URLs in API JSON ("/api/files/…", "/demo/…") point at the API server.
 * On a split deployment they are made absolute so <img> tags on the Pages origin load them.
 */
export function absolutizeMedia(text: string): string {
  if (!API_URL) return text;
  return text.replace(/"\/(api\/files|demo)\//g, `"${API_URL}/$1/`);
}

/** fetch() for the app's own API: adds the API origin, the Bearer token and media URL rewriting. */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = await bearer();
  if (token && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(apiUrl(path), { ...init, headers, credentials: API_URL ? "omit" : "same-origin" });
  if (!API_URL || !(res.headers.get("content-type") ?? "").includes("application/json")) return res;
  const body = absolutizeMedia(await res.text());
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

/** Current in-app path without the base path (for `?next=` links). */
export const appPath = () => (BASE_PATH && location.pathname.startsWith(BASE_PATH) ? location.pathname.slice(BASE_PATH.length) || "/" : location.pathname);

/** Absolute public URL of an in-app path (share links, auth redirects). */
export const siteUrl = (path: string) => `${location.origin}${BASE_PATH}${path}`;
