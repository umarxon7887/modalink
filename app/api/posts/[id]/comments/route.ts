import { z } from "zod";
import { ApiError, handle, parseJson, requireProfile } from "@/lib/api";
import { getRepo } from "@/lib/data";

type Ctx = RouteContext<"/api/posts/[id]/comments">;

async function withAuthors(comments: Awaited<ReturnType<ReturnType<typeof getRepo>["listComments"]>>) {
  const authors = new Map((await getRepo().listProfiles([...new Set(comments.map((c) => c.author_id).filter((x): x is string => !!x))])).map((p) => [p.id, p]));
  return comments.map((c) => ({ ...c, author: c.author_id ? { full_name: authors.get(c.author_id)?.full_name ?? "", handle: authors.get(c.author_id)?.handle ?? "" } : null }));
}

export const GET = handle(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  return Response.json({ comments: await withAuthors(await getRepo().listComments(id)) });
});

/** One-level comments (spec §4.5a). */
export const POST = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const me = await requireProfile();
  const { body_uz } = await parseJson(req, z.object({ body_uz: z.string().trim().min(1).max(600) }));
  if (!(await getRepo().getPost(id))) throw new ApiError("not_found", "Post topilmadi.");
  const c = await getRepo().addComment({ post_id: id, author_id: me.id, body_uz });
  const [dto] = await withAuthors([c]);
  return Response.json({ comment: dto }, { status: 201 });
});
