import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * CORS for the static frontend on another origin (docs/pages-split-plan.md §5).
 * ALLOWED_ORIGINS: comma-separated origins, e.g. "https://user.github.io". Auth is a Bearer token,
 * never a cookie, so credentials are not allowed cross-origin.
 */
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

function corsHeaders(origin: string | null): Record<string, string> | null {
  if (!origin || !ALLOWED_ORIGINS.includes(origin)) return null;
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Authorization,Content-Type",
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
  };
}

/** CORS for /api/*; refreshes the Supabase auth session cookie (no-op in local demo mode). */
export async function proxy(request: NextRequest) {
  const cors = request.nextUrl.pathname.startsWith("/api/") ? corsHeaders(request.headers.get("origin")) : null;
  if (request.method === "OPTIONS" && request.nextUrl.pathname.startsWith("/api/")) return new Response(null, { status: 204, headers: cors ?? {} });
  const withCors = (res: NextResponse) => {
    if (cors) Object.entries(cors).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  };
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  let response = NextResponse.next({ request });
  // cross-origin API calls carry a Bearer token, not the session cookie: nothing to refresh
  if (!url || !key || request.headers.has("authorization")) return withCors(response);
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return withCors(response);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|demo/).*)"],
};
