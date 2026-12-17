import { ApiError, handle, parseJson, requireOwnedWork } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { toWorkDetail } from "@/lib/data/dto";
import type { Work } from "@/lib/data/types";
import { PatchWorkInput } from "@/lib/schemas/api";

type Ctx = RouteContext<"/api/works/[id]">;

/** GET /api/works/:id — editor load: work + versions[]. */
export const GET = handle(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const { work } = await requireOwnedWork(id);
  return Response.json({ work: await toWorkDetail(work) });
});

/** PATCH /api/works/:id — autosave (debounced 1 s on the client). */
export const PATCH = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const { work: existing } = await requireOwnedWork(id);
  const patch = await parseJson(req, PatchWorkInput);
  const repo = getRepo();
  const ids = [patch.current_version_id, patch.cover_version_id, ...(patch.story_version_ids ?? [])].filter((x): x is string => Boolean(x));
  if (ids.length) {
    const vs = await repo.listVersionsByIds(ids);
    if (vs.length !== new Set(ids).size || vs.some((v) => v.work_id !== id)) throw new ApiError("validation", "Versiya bu ishga tegishli emas.");
  }
  // the reference image path is server-owned (set at creation from a version the user owns)
  const studio_doc = patch.studio_doc ? { ...patch.studio_doc, reference: existing.studio_doc?.reference ?? null } : undefined;
  const work = await repo.updateWork(id, { ...patch, ...(studio_doc ? { studio_doc } : {}) } as Partial<Work>);
  return Response.json({ work });
});
