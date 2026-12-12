import { z } from "zod";
import { ApiError, handle, parseJson, requireOrgMember } from "@/lib/api";
import { getRepo } from "@/lib/data";

/** POST {score 1..10} — a member of the organisation judges a contest entry (spec §4.5c). */
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/applications/[id]/judge">) => {
  const { id } = await ctx.params;
  const { score } = await parseJson(req, z.object({ score: z.number().int().min(1).max(10) }));
  const repo = getRepo();
  const app = await repo.getApplication(id);
  if (!app) throw new ApiError("not_found", "Ish topilmadi.");
  const offer = await repo.getOffer(app.offer_id);
  if (!offer || offer.type !== "contest") throw new ApiError("not_found", "Tanlov topilmadi.");
  const { profile } = await requireOrgMember(offer.org_id);
  await repo.setJudgeScore({ application_id: id, judge_id: profile.id, score });
  return Response.json({ judge_score: (await repo.getApplication(id))?.judge_score ?? score });
});
