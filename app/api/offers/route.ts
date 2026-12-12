import { handle, parseJson, requireMyOrg } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { withOrgs } from "@/lib/offers";
import { OfferCreateInput } from "@/lib/schemas/platform";

/** POST /api/offers — create a draft offer for the business's organization (spec §7). */
export const POST = handle(async (req: Request) => {
  const { profile, org } = await requireMyOrg();
  const input = await parseJson(req, OfferCreateInput);
  const offer = await getRepo().createOffer({
    org_id: org.id, created_by: profile.id, type: input.type, status: "draft", title_uz: input.brief.title_uz,
    raw_request: input.raw_request || null, brief: input.brief, tags: input.tags, tags_uz: input.tags_uz,
    budget_uzs: input.brief.budget_uzs, deadline: input.brief.deadline, location_uz: input.brief.location_uz,
    embedding: null, prize_uz: input.prize_uz ?? null, banner_path: null, judge_weight: input.judge_weight ?? 0.6,
    submissions_close_at: input.submissions_close_at ?? null, published_at: null,
  });
  const [dto] = await withOrgs([offer]);
  return Response.json({ offer: dto }, { status: 201 });
});
