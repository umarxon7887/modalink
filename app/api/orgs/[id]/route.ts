import { handle, parseJson, requireOrgMember } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { OrgPatch } from "@/lib/schemas/platform";

export const PATCH = handle(async (req: Request, ctx: RouteContext<"/api/orgs/[id]">) => {
  const { id } = await ctx.params;
  await requireOrgMember(id);
  const patch = await parseJson(req, OrgPatch);
  return Response.json({ org: await getRepo().updateOrg(id, patch) });
});
