import { ApiError, handle, parseJson, requireProfile } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { FollowInput } from "@/lib/schemas/api";

async function target(input: { profile_id?: string; org_id?: string }, me: string) {
  const repo = getRepo();
  if (input.profile_id) {
    if (input.profile_id === me) throw new ApiError("validation", "O'zingizni kuzata olmaysiz.");
    if (!(await repo.getProfile(input.profile_id))) throw new ApiError("not_found", "Profil topilmadi.");
    return { target_profile_id: input.profile_id };
  }
  if (!(await repo.getOrg(input.org_id!))) throw new ApiError("not_found", "Tashkilot topilmadi.");
  return { target_org_id: input.org_id! };
}

/** POST/DELETE /api/follows — "Kuzatish" for designers and organizations (spec §4.3, §4.6). */
export const POST = handle(async (req: Request) => {
  const me = await requireProfile();
  const t = await target(await parseJson(req, FollowInput), me.id);
  await getRepo().follow({ follower_id: me.id, ...t });
  return Response.json({ ok: true });
});

export const DELETE = handle(async (req: Request) => {
  const me = await requireProfile();
  const t = await target(await parseJson(req, FollowInput), me.id);
  await getRepo().unfollow({ follower_id: me.id, ...t });
  return Response.json({ ok: true });
});
