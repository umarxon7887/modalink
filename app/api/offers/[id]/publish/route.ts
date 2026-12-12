import { ApiError, handle, requireMyOrg } from "@/lib/api";
import { embedText } from "@/lib/ai/embed";
import { getRepo } from "@/lib/data";
import { notifyMany } from "@/lib/notify";
import { keywordsFromTags } from "@/lib/match-service";
import { matchesForBrief } from "@/lib/offer-matching";
import { loadOrgOffer } from "@/lib/offers";

export const maxDuration = 120;

/** POST /api/offers/:id/publish — draft → open; embedding, top-12 offer_matches with reasons, notifications (spec §4.7). */
export const POST = handle(async (_req: Request, ctx: RouteContext<"/api/offers/[id]/publish">) => {
  const { id } = await ctx.params;
  const { profile, org } = await requireMyOrg();
  const offer = await loadOrgOffer(id, org.id);
  if (offer.status !== "draft") throw new ApiError("closed", "Taklif allaqachon e'lon qilingan.");
  if (!offer.tags) throw new ApiError("validation", "Avval brief yarating.");
  const repo = getRepo();
  const embedding = await embedText(keywordsFromTags(offer.tags).join(", "));
  const matches = await matchesForBrief(profile, offer.brief, offer.tags, true);
  const now = new Date().toISOString();
  await repo.replaceOfferMatches(
    id,
    matches.slice(0, 12).map((m) => ({ designer_id: m.designer.id, score: m.score, why_uz: m.why_uz, work_ids: m.works.map((w) => w.id), notified_at: now })),
  );
  await notifyMany(
    matches.slice(0, 12).map((m) => ({
      user_id: m.designer.id,
      kind: "offer_match",
      title_uz: `Sizga ${m.score}% mos taklif: ${offer.title_uz}`,
      body_uz: m.why_uz ?? `${org.name} yangi taklif e'lon qildi.`,
      href: `/takliflar/${id}`,
    })),
  );
  await repo.updateOffer(id, { status: "open", published_at: now, ...(embedding ? { embedding } : {}) });
  return Response.json({ offer: { id, status: "open" }, matched: Math.min(12, matches.length), url: `/takliflar/${id}` });
});
