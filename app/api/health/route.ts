import { getRepo } from "@/lib/data";

/** GET /api/health → 200 {ok, store}: liveness check for the API server (docs/deploy-cloudflare.md). */
export function GET() {
  return Response.json({ ok: true, store: getRepo().kind, demo: process.env.DEMO_MODE === "true" }, { headers: { "Cache-Control": "no-store" } });
}
