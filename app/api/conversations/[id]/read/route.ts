import { handle, requireProfile } from "@/lib/api";
import { requireMember } from "@/lib/chat";
import { getRepo } from "@/lib/data";

export const POST = handle(async (_req: Request, ctx: RouteContext<"/api/conversations/[id]/read">) => {
  const { id } = await ctx.params;
  const me = await requireProfile();
  await requireMember(id, me.id);
  await getRepo().markRead(id, me.id);
  return Response.json({ ok: true });
});
