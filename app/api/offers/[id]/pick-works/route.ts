import { ApiError, handle, requireRole } from "@/lib/api";
import { pickWorksFor } from "@/lib/applications";
import { getRepo } from "@/lib/data";

/** POST — AI pre-selects the designer's 3 best-fitting works for the reply dialog (spec §4.8). */
export const POST = handle(async (_req: Request, ctx: RouteContext<"/api/offers/[id]/pick-works">) => {
  const { id } = await ctx.params;
  const profile = await requireRole("designer");
  const offer = await getRepo().getOffer(id);
  if (!offer || offer.status === "draft") throw new ApiError("not_found", "Taklif topilmadi.");
  return Response.json({ work_ids: await pickWorksFor(profile, offer) });
});
