import { ApiError, handle, parseJson, requireMyOrg } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { getSessionUser } from "@/lib/data/session";
import { loadOrgOffer, withOrgs } from "@/lib/offers";
import { OfferCreateInput } from "@/lib/schemas/platform";

type Ctx = RouteContext<"/api/offers/[id]">;

/** GET /api/offers/:id — open offers for everyone; drafts only for the owning org. */
export const GET = handle(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const repo = getRepo();
  const offer = await repo.getOffer(id);
  if (!offer) throw new ApiError("not_found", "Taklif topilmadi.");
  if (offer.status === "draft") {
    const u = await getSessionUser();
    const members = await repo.listOrgMembers(offer.org_id);
    if (!u || !members.some((m) => m.user_id === u.id)) throw new ApiError("not_found", "Taklif topilmadi.");
  }
  const [dto] = await withOrgs([offer]);
  return Response.json({ offer: dto });
});

/** PATCH /api/offers/:id — edit a draft. */
export const PATCH = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const { org } = await requireMyOrg();
  const offer = await loadOrgOffer(id, org.id);
  if (offer.status !== "draft") throw new ApiError("closed", "E'lon qilingan taklifni tahrirlab bo'lmaydi.");
  const input = await parseJson(req, OfferCreateInput.partial());
  const updated = await getRepo().updateOffer(id, {
    ...input,
    ...(input.brief ? { title_uz: input.brief.title_uz, budget_uzs: input.brief.budget_uzs, deadline: input.brief.deadline, location_uz: input.brief.location_uz } : {}),
  });
  const [dto] = await withOrgs([updated]);
  return Response.json({ offer: dto });
});
