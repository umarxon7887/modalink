import { ApiError, handle, parseJson, requireRole } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { OrgInput } from "@/lib/schemas/platform";

/** POST /api/orgs — business creates its organization; creator becomes owner (spec §7). */
export const POST = handle(async (req: Request) => {
  const profile = await requireRole("business");
  const input = await parseJson(req, OrgInput);
  const repo = getRepo();
  if ((await repo.listMemberships(profile.id)).length) throw new ApiError("already_exists", "Sizda allaqachon tashkilot bor.");
  if (await repo.getOrgBySlug(input.slug)) throw new ApiError("already_exists", "Bu manzil band. Boshqasini tanlang.");
  const org = await repo.createOrg({
    slug: input.slug, name: input.name, kind: input.kind, city: input.city || null, founded_year: input.founded_year ?? null,
    size: input.size || null, logo_url: null, website: input.website || null, description_uz: input.description_uz || null,
    looking_for_uz: input.looking_for_uz || null, tags: input.tags,
  });
  await repo.addOrgMember({ org_id: org.id, user_id: profile.id, role: "owner" });
  return Response.json({ org }, { status: 201 });
});
