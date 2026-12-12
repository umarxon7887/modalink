import { ApiError, handle } from "@/lib/api";
import { getRepo } from "@/lib/data";

/** GET /api/events/:slug — event, participating businesses, program (spec §7). */
export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/events/[slug]">) => {
  const repo = getRepo();
  const event = await repo.getEventBySlug((await ctx.params).slug);
  if (!event) throw new ApiError("not_found", "Tadbir topilmadi.");
  const participants = await repo.listParticipants(event.id);
  const orgs = await repo.listOrgs([...new Set(participants.filter((p) => p.org_id).map((p) => p.org_id!))]);
  return Response.json({ event, businesses: orgs, designers: participants.filter((p) => p.role === "designer").length });
});
