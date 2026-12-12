import { ApiError, handle, parseJson, requireProfile, requireUser } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { ProfileInput, ProfilePatch } from "@/lib/schemas/api";

/** Create or update the signed-in user's designer profile (spec §9 phase 3 form). */
export const POST = handle(async (req: Request) => {
  const user = await requireUser();
  const input = await parseJson(req, ProfileInput);
  const repo = getRepo();
  const taken = await repo.getProfileByHandle(input.handle);
  if (taken && taken.id !== user.id) throw new ApiError("conflict", "Bu nom band. Boshqa handle tanlang.");
  const existing = await repo.getProfile(user.id);
  const data = {
    full_name: input.full_name,
    handle: input.handle,
    city: input.city,
    school: input.school || null,
    grad_year: input.grad_year ?? null,
    contact_url: input.contact_url || null,
    open_to: input.role === "business" ? [] : input.open_to,
  };
  // role is chosen once at onboarding (spec §4.1) and not changed by later edits
  const profile = existing ? await repo.updateProfile(user.id, data) : await repo.insertProfile({ id: user.id, ...data, role: input.role });
  return Response.json({ profile });
});

/** PATCH /api/profile — profile owner edits services, favourite work, education, open_to (spec §4.3). */
export const PATCH = handle(async (req: Request) => {
  const me = await requireProfile();
  const patch = await parseJson(req, ProfilePatch);
  if (patch.favorite_work_id) {
    const w = await getRepo().getWork(patch.favorite_work_id);
    if (!w || w.owner_id !== me.id || w.status !== "published") throw new ApiError("validation", "Faqat o'z nashr qilingan ishingizni tanlang.");
  }
  if (patch.services?.some((s) => s.price_from != null && s.price_to != null && s.price_to < s.price_from)) {
    throw new ApiError("validation", "Narx oralig'i noto'g'ri.");
  }
  return Response.json({ profile: await getRepo().updateProfile(me.id, patch) });
});
