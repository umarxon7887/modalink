import { handle, requireProfile } from "@/lib/api";
import { hydrateMessages } from "@/lib/chat-hydrate";
import { loadMix, mixWorks } from "@/lib/mixer";

export const maxDuration = 300;

/** POST — "Yana variant": the same pair again with the roles of the two works swapped. */
export const POST = handle(async (_req: Request, ctx: RouteContext<"/api/mix/[messageId]/again">) => {
  const me = await requireProfile();
  const { mix, room } = await loadMix((await ctx.params).messageId, me);
  const { message, warning_uz } = await mixWorks(me, room, mix.work_ids, mix.variant + 1);
  const [hydrated] = await hydrateMessages([message]);
  return Response.json({ message: hydrated, warning_uz }, { status: 201 });
});
