import { ApiError, handle, requireMyOrg } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { loadOrgOffer } from "@/lib/offers";

export const maxDuration = 120;

/** POST /api/offers/:id/publish — draft → open. Matching + notifications are added in stage 3. */
export const POST = handle(async (_req: Request, ctx: RouteContext<"/api/offers/[id]/publish">) => {
  const { id } = await ctx.params;
  const { org } = await requireMyOrg();
  const offer = await loadOrgOffer(id, org.id);
  if (offer.status !== "draft") throw new ApiError("closed", "Taklif allaqachon e'lon qilingan.");
  const updated = await getRepo().updateOffer(id, { status: "open", published_at: new Date().toISOString() });
  return Response.json({ offer: { id: updated.id, status: updated.status }, url: `/takliflar/${id}` });
});
