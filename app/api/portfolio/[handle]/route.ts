import { getRepo } from "@/lib/data";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const maxDuration = 60;

/** GET — server-rendered PDF portfolio of a designer's public works (spec §4.3). */
export async function GET(req: Request, ctx: RouteContext<"/api/portfolio/[handle]">) {
  if (!rateLimit(`pdf:${clientIp(req)}`, 10, 60_000)) return new Response("Juda ko'p so'rov", { status: 429 });
  const profile = await getRepo().getProfileByHandle((await ctx.params).handle);
  if (!profile || profile.role !== "designer") return new Response("Not found", { status: 404 });
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(req.url).origin;
  // @react-pdf/renderer reads font data from disk at load time: works on Node, not on Cloudflare Workers.
  const lib = await import("@/lib/portfolio-pdf").catch(() => null);
  if (!lib) return Response.json({ error: { code: "unavailable", message_uz: "PDF bu serverda yaratilmaydi — sahifani chop eting (Ctrl+P → PDF)." } }, { status: 501 });
  const pdf = await lib.portfolioPdf(profile, origin);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${profile.handle}-portfolio.pdf"`,
      "Cache-Control": "private, max-age=60",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
