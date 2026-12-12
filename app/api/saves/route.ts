import { ApiError, handle, parseJson, requireProfile } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { SaveInput } from "@/lib/schemas/api";

/** POST/DELETE /api/saves — save a work from the Katalog. */
export const POST = handle(async (req: Request) => {
  const p = await requireProfile();
  const { work_id } = await parseJson(req, SaveInput);
  const work = await getRepo().getWork(work_id);
  if (!work || work.status !== "published" || work.visibility !== "public") throw new ApiError("not_found", "Ish topilmadi.");
  await getRepo().addSave(p.id, work_id);
  return Response.json({ ok: true });
});

export const DELETE = handle(async (req: Request) => {
  const p = await requireProfile();
  const { work_id } = await parseJson(req, SaveInput);
  await getRepo().removeSave(p.id, work_id);
  return Response.json({ ok: true });
});
