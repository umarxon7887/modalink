import { ApiError, handle, requireProfile } from "@/lib/api";
import { getRepo } from "@/lib/data";

/** POST /api/rooms/:slug/join — membership is granted by the server (spec §10 security). */
export const POST = handle(async (_req: Request, ctx: RouteContext<"/api/rooms/[slug]/join">) => {
  const { slug } = await ctx.params;
  const me = await requireProfile();
  const room = await getRepo().getConversationBySlug(slug);
  if (!room || room.kind !== "room") throw new ApiError("not_found", "Xona topilmadi.");
  await getRepo().addConversationMember(room.id, me.id);
  return Response.json({ ok: true, conversation_id: room.id });
});
