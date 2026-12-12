import { z } from "zod";
import { ApiError, handle, parseJson, requireProfile } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { makeSlots } from "@/lib/fair";

/** POST {role} — designer registers; a business books a stand (its 12 ten-minute slots are created). */
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/events/[slug]/register">) => {
  const me = await requireProfile();
  const { role } = await parseJson(req, z.object({ role: z.enum(["designer", "business"]) }));
  const repo = getRepo();
  const event = await repo.getEventBySlug((await ctx.params).slug);
  if (!event) throw new ApiError("not_found", "Tadbir topilmadi.");
  if (!event.registration_open) throw new ApiError("closed", "Ro'yxat yopilgan.");
  if (role !== me.role) throw new ApiError("forbidden_role", role === "business" ? "Stendni biznes akkaunti band qiladi." : "Dizayner sifatida qatnashish uchun dizayner akkaunti kerak.");
  let orgId: string | null = null;
  if (role === "business") {
    const [m] = await repo.listMemberships(me.id);
    if (!m) throw new ApiError("not_found", "Avval tashkilot sahifasini yarating.");
    orgId = m.org_id;
    if (event.starts_at) await repo.createSlots(event.id, orgId, makeSlots(event.starts_at));
  }
  await repo.addParticipant({ event_id: event.id, profile_id: me.id, org_id: orgId, role });
  return Response.json({ ok: true });
});
