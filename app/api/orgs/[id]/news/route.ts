import { z } from "zod";
import { handle, parseJson, requireOrgMember } from "@/lib/api";
import { getRepo } from "@/lib/data";

export const POST = handle(async (req: Request, ctx: RouteContext<"/api/orgs/[id]/news">) => {
  const { id } = await ctx.params;
  await requireOrgMember(id);
  const { body_uz } = await parseJson(req, z.object({ body_uz: z.string().trim().min(3).max(600) }));
  return Response.json({ news: await getRepo().addOrgNews(id, body_uz) }, { status: 201 });
});
