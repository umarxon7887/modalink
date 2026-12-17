import { z } from "zod";
import { ApiError, handle, parseJson, requireOwnedWork } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { toVersionDTOs } from "@/lib/data/dto";
import { loadOwnVersion, saveGeneratedVersion } from "@/lib/ai/run";
import type { AttachedRef } from "@/lib/studio/attachments";

type Ctx = { params: Promise<{ id: string }> };
const input = z.object({ version_id: z.string().uuid() });

/**
 * POST /api/works/:id/adopt — "Ishga saqlash": copy an AI idea variant (made from this work on /studio/goya)
 * into this work as a new version, child of its current one, and make it current. No AI call, no credit.
 */
export const POST = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const { profile, work } = await requireOwnedWork(id, { ownerOnly: true });
  const { version_id } = await parseJson(req, input);
  const repo = getRepo();
  const src = await repo.getVersion(version_id);
  const srcWork = src ? await repo.getWork(src.work_id) : null;
  const refs = (src?.params?.attached as AttachedRef[] | undefined) ?? [];
  if (!src || !srcWork || srcWork.owner_id !== profile.id || !refs.some((r) => r.work_id === work.id)) {
    throw new ApiError("validation", "Bu variant shu ishdan yaratilmagan.");
  }
  const { png } = await loadOwnVersion(srcWork, src.id);
  const version = await saveGeneratedVersion({
    profile, work, png, kind: "edit", model: "ideas", parentId: work.current_version_id ?? null,
    promptUz: src.prompt_uz, promptEn: src.prompt_en,
    params: { ...(src.params ?? {}), adopted_from: src.id },
  });
  await repo.updateWork(work.id, { current_version_id: version.id });
  const [dto] = await toVersionDTOs([version]);
  return Response.json({ version: dto }, { status: 201 });
});
