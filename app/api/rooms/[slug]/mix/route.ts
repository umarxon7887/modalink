import { z } from "zod";
import { ApiError, handle, parseJson, requireProfile } from "@/lib/api";
import { hydrateMessages } from "@/lib/chat-hydrate";
import { getRepo } from "@/lib/data";
import { mixWorks } from "@/lib/mixer";

export const maxDuration = 300;

/** POST — AI Mixer (spec §4.5b): blend two published works; the result is posted to the room. */
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/rooms/[slug]/mix">) => {
  const { slug } = await ctx.params;
  const me = await requireProfile();
  const { work_ids } = await parseJson(req, z.object({ work_ids: z.tuple([z.string().uuid(), z.string().uuid()]) }));
  const repo = getRepo();
  const room = await repo.getConversationBySlug(slug);
  if (!room || room.kind !== "room") throw new ApiError("not_found", "Xona topilmadi.");
  const members = await repo.listConversationMembers(room.id);
  if (!members.some((m) => m.user_id === me.id)) throw new ApiError("forbidden", "Avval xonaga qo'shiling.");
  const { message, warning_uz } = await mixWorks(me, room, work_ids);
  const [hydrated] = await hydrateMessages([message]);
  return Response.json({ message: hydrated, warning_uz }, { status: 201 });
});
