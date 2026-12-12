import { ApiError, handle, requireOwnedWork } from "@/lib/api";
import { getRepo } from "@/lib/data";

/** POST /api/works/:id/revert — "Qaytarish": current_version_id → parent_id of the current AI version (spec §8). */
export const POST = handle(async (_req: Request, ctx: RouteContext<"/api/works/[id]/revert">) => {
  const { id } = await ctx.params;
  const { work } = await requireOwnedWork(id);
  const repo = getRepo();
  const current = work.current_version_id ? await repo.getVersion(work.current_version_id) : null;
  if (!current || current.kind === "sketch" || !current.parent_id) throw new ApiError("validation", "Qaytariladigan AI o'zgarishi yo'q.");
  const updated = await repo.updateWork(id, { current_version_id: current.parent_id });
  return Response.json({ work: updated });
});
