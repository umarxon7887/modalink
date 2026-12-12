import { z } from "zod";
import { ApiError, handle, parseJson, requireOwnedWork } from "@/lib/api";
import { getRepo } from "@/lib/data";

/** PATCH /api/versions/:id — star a variant (F2 ★). */
export const PATCH = handle(async (req: Request, ctx: RouteContext<"/api/versions/[id]">) => {
  const { id } = await ctx.params;
  const { is_starred } = await parseJson(req, z.object({ is_starred: z.boolean() }));
  const repo = getRepo();
  const v = await repo.getVersion(id);
  if (!v) throw new ApiError("not_found", "Versiya topilmadi.");
  await requireOwnedWork(v.work_id);
  return Response.json({ version: await repo.updateVersion(id, { is_starred }) });
});
