import { z } from "zod";
import { ApiError, handle, parseJson, requireProfile } from "@/lib/api";
import { getRepo } from "@/lib/data";

export const POST = handle(async (req: Request, ctx: RouteContext<"/api/posts/[id]/poll-vote">) => {
  const { id } = await ctx.params;
  const me = await requireProfile();
  const { option_idx } = await parseJson(req, z.object({ option_idx: z.number().int().min(0).max(3) }));
  const post = await getRepo().getPost(id);
  if (!post?.poll || option_idx >= post.poll.options.length) throw new ApiError("not_found", "So'rovnoma topilmadi.");
  const updated = await getRepo().votePoll(id, me.id, option_idx);
  return Response.json({ poll: updated.poll, my_vote: option_idx });
});
