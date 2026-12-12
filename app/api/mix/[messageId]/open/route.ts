import { handle, requireProfile } from "@/lib/api";
import { openMixInStudio } from "@/lib/mixer";

/** POST — "Studio'da ochish": copy the blend into a new Studio work of the viewer. */
export const POST = handle(async (_req: Request, ctx: RouteContext<"/api/mix/[messageId]/open">) => {
  const me = await requireProfile();
  const work = await openMixInStudio(me, (await ctx.params).messageId);
  return Response.json({ work_id: work.id, url: `/studio/${work.id}` }, { status: 201 });
});
