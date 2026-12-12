import { ApiError, handle, requireProfile } from "@/lib/api";
import { getRepo } from "@/lib/data";

export const POST = handle(async (_req: Request, ctx: RouteContext<"/api/posts/[id]/like">) => {
  const { id } = await ctx.params;
  const me = await requireProfile();
  if (!(await getRepo().getPost(id))) throw new ApiError("not_found", "Post topilmadi.");
  return Response.json(await getRepo().toggleLike(id, me.id));
});
