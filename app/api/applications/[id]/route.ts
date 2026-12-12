import { z } from "zod";
import { ApiError, handle, parseJson, requireOrgMember } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { notify } from "@/lib/notify";
import { onSelected } from "@/lib/selection";
import { STAGE_UZ, STAGES } from "@/lib/schemas/platform";

/** PATCH /api/applications/:id {stage} — kanban move by an org member; designer is notified; "selected" opens a chat. */
export const PATCH = handle(async (req: Request, ctx: RouteContext<"/api/applications/[id]">) => {
  const { id } = await ctx.params;
  const { stage } = await parseJson(req, z.object({ stage: z.enum(STAGES) }));
  const repo = getRepo();
  const app = await repo.getApplication(id);
  if (!app) throw new ApiError("not_found", "Javob topilmadi.");
  const offer = await repo.getOffer(app.offer_id);
  if (!offer) throw new ApiError("not_found", "Taklif topilmadi.");
  const { profile, org } = await requireOrgMember(offer.org_id);
  if (app.stage === stage) return Response.json({ application: app });
  const updated = await repo.updateApplication(id, { stage });
  await notify({
    user_id: app.designer_id,
    kind: "stage_change",
    title_uz: `"${offer.title_uz}": arizangiz holati — ${STAGE_UZ[stage]}`,
    body_uz: `${org.name} arizangizni "${STAGE_UZ[stage]}" bosqichiga o'tkazdi.`,
    href: `/takliflar/${offer.id}`,
  });
  let conversationId: string | null = null;
  if (stage === "selected") conversationId = await onSelected({ actor: profile, org, offer, application: updated });
  return Response.json({ application: updated, conversation_id: conversationId });
});
