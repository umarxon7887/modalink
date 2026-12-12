import { handle } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { getSessionUser } from "@/lib/data/session";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { today, viewerKey } from "@/lib/views";

/** POST — count one view of a published work (once per viewer per day; owner's own views are ignored). */
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/works/[id]/view">) => {
  const { id } = await ctx.params;
  const ip = clientIp(req);
  if (!rateLimit(`view:${ip}`, 120, 60_000)) return new Response(null, { status: 204 });
  const repo = getRepo();
  const work = await repo.getWork(id);
  if (!work || work.status !== "published") return new Response(null, { status: 204 });
  const user = await getSessionUser().catch(() => null);
  if (user?.id === work.owner_id) return new Response(null, { status: 204 });
  const day = today();
  await repo.recordView(work.id, viewerKey({ userId: user?.id, ip, ua: req.headers.get("user-agent") ?? "" }, day), day);
  return new Response(null, { status: 204 });
});
