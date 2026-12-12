import { ApiError, handle, requireRole } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { recommendBusinesses } from "@/lib/fair-service";

/** GET — designer: 3 businesses + reasons + free slots (spec §4.9). */
export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/events/[slug]/recommendations">) => {
  const me = await requireRole("designer");
  const event = await getRepo().getEventBySlug((await ctx.params).slug);
  if (!event) throw new ApiError("not_found", "Tadbir topilmadi.");
  return Response.json({ recommendations: await recommendBusinesses(me, event) });
});
