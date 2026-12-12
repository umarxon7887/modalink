import { z } from "zod";
import { handle, parseJson, requireProfile } from "@/lib/api";
import { getRepo } from "@/lib/data";

export const POST = handle(async (req: Request) => {
  const me = await requireProfile();
  const { ids } = await parseJson(req, z.object({ ids: z.array(z.string().uuid()).max(100).optional() }));
  await getRepo().markNotificationsRead(me.id, ids);
  return Response.json({ ok: true });
});
