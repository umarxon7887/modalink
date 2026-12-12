import { randomUUID } from "node:crypto";
import { ApiError, handle, requireOwnedWork } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { toVersionDTOs } from "@/lib/data/dto";
import { normaliseUpload } from "@/lib/images";

/**
 * POST /api/works/:id/sketch — multipart `file` (upload or canvas PNG).
 * Optional `replace_version_id`: overwrite that sketch in place while it has no derived versions
 * (keeps History clean during drawing autosave).
 */
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/works/[id]/sketch">) => {
  const { id } = await ctx.params;
  const { profile, work } = await requireOwnedWork(id);
  const form = await req.formData().catch(() => {
    throw new ApiError("validation", "Rasm fayli topilmadi.");
  });
  const file = form.get("file");
  if (!(file instanceof Blob)) throw new ApiError("validation", "Rasm fayli topilmadi.");
  const png = await normaliseUpload(Buffer.from(await file.arrayBuffer()), { flattenWhite: true });
  const repo = getRepo();

  const replaceId = form.get("replace_version_id");
  if (typeof replaceId === "string" && replaceId) {
    const old = await repo.getVersion(replaceId);
    const versions = await repo.listVersions(work.id);
    if (old && old.work_id === work.id && old.kind === "sketch" && !versions.some((v) => v.parent_id === old.id)) {
      await repo.putFile(old.image_path, png, "image/png");
      const [dto] = await toVersionDTOs([old]);
      return Response.json({ version: { ...dto, image_url: `${dto.image_url}${dto.image_url.includes("?") ? "&" : "?"}v=${Date.now()}` } });
    }
  }

  const vid = randomUUID();
  const path = `${profile.id}/${work.id}/${vid}.png`;
  await repo.putFile(path, png, "image/png");
  const version = await repo.createVersion({ id: vid, work_id: work.id, parent_id: null, kind: "sketch", image_path: path, prompt_uz: null, prompt_en: null, params: null, model: null });
  if (!work.cover_version_id) await repo.updateWork(work.id, { cover_version_id: vid });
  const [dto] = await toVersionDTOs([version]);
  return Response.json({ version: dto }, { status: 201 });
});
