import { z } from "zod";
import { ApiError, handle, parseJson, requireProfile } from "@/lib/api";
import { sendMessage } from "@/lib/chat";
import { getRepo } from "@/lib/data";

/** POST — "Birgalikdagi loyiha": a shared Studio work (owner + collaborator) announced in the room (spec §4.5b). */
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/rooms/[slug]/project">) => {
  const { slug } = await ctx.params;
  const me = await requireProfile();
  const { partner_id, title } = await parseJson(req, z.object({ partner_id: z.string().uuid(), title: z.string().trim().min(2).max(80) }));
  const repo = getRepo();
  const room = await repo.getConversationBySlug(slug);
  if (!room || room.kind !== "room") throw new ApiError("not_found", "Xona topilmadi.");
  const members = await repo.listConversationMembers(room.id);
  if (!members.some((m) => m.user_id === me.id)) throw new ApiError("forbidden", "Avval xonaga qo'shiling.");
  if (partner_id === me.id || !members.some((m) => m.user_id === partner_id)) throw new ApiError("validation", "Hamkor shu xona a'zosi bo'lishi kerak.");
  const work = await repo.createWork(me.id, title);
  await repo.updateWork(work.id, { collaborators: [partner_id] });
  const partner = await repo.getProfile(partner_id);
  await sendMessage(room, null, { kind: "system", body: `${me.full_name} va ${partner?.full_name ?? ""} "${title}" birgalikdagi loyihasini boshladi.`, work_ids: null, payload: { work_id: work.id } });
  return Response.json({ work_id: work.id, url: `/studio/${work.id}` }, { status: 201 });
});
