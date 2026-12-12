import "server-only";
import { getRepo } from "@/lib/data";
import type { FairEvent, Organization, Profile } from "@/lib/data/types";
import { explain, keywordsFromTags } from "@/lib/match-service";
import { applyAdjustment, designerScore, toPercent } from "@/lib/matching";
import { scoreWork } from "@/lib/search";

export interface FairRecommendation {
  org: Pick<Organization, "id" | "slug" | "name" | "city" | "logo_url">;
  score: number;
  why_uz: string | null;
  free_slots: { id: string; starts_at: string }[];
}

/**
 * "AI: shu 3 biznes bilan uchrashing" (spec §4.9): the designer's published works are scored against each
 * participating business's open offers (same 55–100 formula as matching), reasons come from explainMatches
 * in designer mode, plus each business's free 10-minute slots.
 */
export async function recommendBusinesses(viewer: Profile, event: FairEvent): Promise<FairRecommendation[]> {
  const repo = getRepo();
  const [participants, slots, myWorks] = await Promise.all([repo.listParticipants(event.id), repo.listSlots(event.id), repo.listWorksByOwner(viewer.id, { publishedOnly: true })]);
  const orgIds = [...new Set(participants.filter((p) => p.role === "business" && p.org_id).map((p) => p.org_id!))];
  const orgs = await repo.listOrgs(orgIds);
  const offersByOrg = new Map<string, Awaited<ReturnType<typeof repo.listOffers>>>();
  for (const o of orgs) offersByOrg.set(o.id, await repo.listOffers({ orgId: o.id, status: ["open"] }));
  const scored = orgs
    .map((o) => {
      const kw = [...new Set((offersByOrg.get(o.id) ?? []).flatMap((x) => (x.tags ? keywordsFromTags(x.tags) : [])).concat(o.tags ?? []))];
      const sims = myWorks.map((w) => scoreWork(w, kw)).sort((a, b) => b - a);
      const max = sims[0] ?? 0;
      const top3 = sims.slice(0, 3);
      const mean = top3.length ? top3.reduce((a, b) => a + b, 0) / top3.length : 0;
      return { o, kw, percent: toPercent(designerScore({ max_sim: max, mean_top3: mean, open_bonus: viewer.open_to.length ? 1 : 0 })) };
    })
    .sort((a, b) => b.percent - a.percent)
    .slice(0, 3);
  const myKw = [...new Set(myWorks.flatMap((w) => (w.tags ? [...w.tags.style, w.tags.garment_type, ...w.tags.fabric, ...w.tags.season] : [])))];
  const reasons = await explain(
    viewer,
    `Designer portfolio: ${myKw.join(", ")}`,
    myKw,
    scored.map(({ o }) => ({
      id: o.id,
      city: o.city,
      open_to: [],
      style_summary: o.looking_for_uz,
      works: (offersByOrg.get(o.id) ?? []).slice(0, 3).map((x) => ({ title: x.title_uz, tags: x.tags ? { ...x.tags, colors: [], occasion: [] } : null, tags_uz: x.tags_uz ? { ...x.tags_uz, colors: [], occasion: [] } : null })),
    })),
    "designer",
  );
  return scored.map(({ o, percent }) => {
    const ex = reasons.get(o.id);
    return {
      org: { id: o.id, slug: o.slug, name: o.name, city: o.city, logo_url: o.logo_url },
      score: ex ? applyAdjustment(percent, ex.score_adj) : percent,
      why_uz: ex?.why_uz ?? null,
      free_slots: slots.filter((s) => s.org_id === o.id && !s.booked_by).slice(0, 6).map((s) => ({ id: s.id, starts_at: s.starts_at })),
    };
  });
}
