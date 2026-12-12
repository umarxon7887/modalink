import { handle, parseJson, requireProfile } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { toWorkCards } from "@/lib/data/dto";
import { CreateWorkInput } from "@/lib/schemas/api";

/** POST /api/works — empty draft (spec §7). */
export const POST = handle(async (req: Request) => {
  const profile = await requireProfile();
  const { title } = await parseJson(req, CreateWorkInput);
  const work = await getRepo().createWork(profile.id, title);
  return Response.json({ work }, { status: 201 });
});

/** GET /api/works?mine=1 — "Mening ishlarim". */
export const GET = handle(async () => {
  const profile = await requireProfile();
  const works = await getRepo().listWorksByOwner(profile.id);
  return Response.json({ works: await toWorkCards(works) });
});
