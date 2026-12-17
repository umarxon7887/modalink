import { ApiError, handle, parseJson, requireProfile } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { toWorkCards } from "@/lib/data/dto";
import { CreateWorkInput } from "@/lib/schemas/api";
import { newStudioDoc } from "@/lib/studio/doc";

/** POST /api/works — empty draft (spec §7) with its eskiz studio document (docs/eskiz-studio §2). */
export const POST = handle(async (req: Request) => {
  const profile = await requireProfile();
  const input = await parseJson(req, CreateWorkInput);
  const repo = getRepo();

  let reference = null;
  if (input.reference_version_id) {
    const v = await repo.getVersion(input.reference_version_id);
    const src = v ? await repo.getWork(v.work_id) : null;
    if (!v || !src || src.owner_id !== profile.id) throw new ApiError("validation", "Rasm topilmadi.");
    reference = { image_url: "", image_path: v.image_path, opacity: 0.3 };
  }

  const studio_doc = newStudioDoc({ garment: input.garment_type, paper: input.paper, template: input.template ?? null, reference });
  const work = await repo.createWork(profile.id, input.title, {
    garment_type: input.garment_type ?? null,
    studio_doc,
    last_mode: input.last_mode ?? "eskiz",
  });
  return Response.json({ work }, { status: 201 });
});

/** GET /api/works?mine=1 — "Mening ishlarim". */
export const GET = handle(async () => {
  const profile = await requireProfile();
  const works = await getRepo().listWorksByOwner(profile.id);
  return Response.json({ works: await toWorkCards(works) });
});
