import { ApiError, handle, parseJson, requireOrgMember, requireRole } from "@/lib/api";
import { buildResponses } from "@/lib/applications";
import { getRepo } from "@/lib/data";
import { notifyMany } from "@/lib/notify";
import { ApplicationInput } from "@/lib/schemas/platform";

type Ctx = RouteContext<"/api/offers/[id]/applications">;

/** POST — designer replies with message, price, days and 1–3 own works (contest: exactly 1). */
export const POST = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const profile = await requireRole("designer");
  const input = await parseJson(req, ApplicationInput);
  const repo = getRepo();
  const offer = await repo.getOffer(id);
  if (!offer || offer.status === "draft") throw new ApiError("not_found", "Taklif topilmadi.");
  if (offer.status !== "open") throw new ApiError("closed", "Bu taklif endi javob qabul qilmaydi.");
  if (offer.type === "contest" && input.work_ids.length !== 1) throw new ApiError("validation", "Tanlovga bitta ish topshiriladi.");
  if (offer.type === "contest" && offer.submissions_close_at && offer.submissions_close_at < new Date().toISOString()) throw new ApiError("closed", "Topshirish muddati tugagan.");
  const works = await Promise.all(input.work_ids.map((w) => repo.getWork(w)));
  if (works.some((w) => !w || w.owner_id !== profile.id || w.status !== "published")) throw new ApiError("validation", "Faqat o'zingizning nashr qilingan ishlaringizni biriktiring.");
  let app;
  try {
    app = await repo.createApplication({ offer_id: id, designer_id: profile.id, message_uz: input.message_uz, price_uzs: input.price_uzs ?? null, days: input.days ?? null, work_ids: input.work_ids });
  } catch (e) {
    if ((e as { code?: string }).code === "already_exists") throw new ApiError("already_exists", "Siz bu taklifga allaqachon javob bergansiz.");
    throw e;
  }
  const members = await repo.listOrgMembers(offer.org_id);
  await notifyMany(
    members.map((m) => ({
      user_id: m.user_id,
      kind: "application" as const,
      title_uz: `${profile.full_name} "${offer.title_uz}" taklifiga javob berdi`,
      body_uz: input.message_uz.slice(0, 140),
      href: `/takliflar/${id}`,
    })),
  );
  return Response.json({ application: app }, { status: 201 });
});

/** GET — org members only: responses + reasons + AI summary (spec §7). */
export const GET = handle(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const offer = await getRepo().getOffer(id);
  if (!offer) throw new ApiError("not_found", "Taklif topilmadi.");
  const { profile } = await requireOrgMember(offer.org_id);
  return Response.json(await buildResponses(profile, offer));
});
