import "server-only";
import { pickBestWorks, summarizeResponses } from "@/lib/ai/claude";
import { MODELS } from "@/lib/ai/config";
import { demoSummarizeResponses } from "@/lib/ai/demo";
import { runAiJob } from "@/lib/ai/run";
import { getRepo } from "@/lib/data";
import { toWorkCards } from "@/lib/data/dto";
import type { Application, Offer, Profile, WorkCardDTO } from "@/lib/data/types";
import { explain, keywordsFromTags } from "@/lib/match-service";
import { aggregate, applyAdjustment, rankCandidates } from "@/lib/matching";
import { TtlCache } from "@/lib/rate-limit";
import type { ResponsesSummary } from "@/lib/schemas/platform";
import { scoreWork } from "@/lib/search";

export interface ResponseDTO {
  application: Application;
  designer: Pick<Profile, "id" | "handle" | "full_name" | "avatar_url" | "city" | "grad_year" | "open_to">;
  works: WorkCardDTO[];
  score: number;
  why_uz: string | null;
}

const summaryCache = new TtlCache<ResponsesSummary>(10 * 60_000);

/** The designer's 3 public works closest to the offer (AI picks in real mode; lexical in demo). */
export async function pickWorksFor(profile: Profile, offer: Offer): Promise<string[]> {
  const repo = getRepo();
  const works = (await repo.listWorksByOwner(profile.id, { publishedOnly: true })).filter((w) => w.tags);
  if (!works.length) return [];
  const kw = offer.tags ? keywordsFromTags(offer.tags) : [];
  const lexical = [...works].sort((a, b) => scoreWork(b, kw) - scoreWork(a, kw)).map((w) => w.id);
  const { value } = await runAiJob({ profile, work: null, task: "pick_works", cost: 0 }, async (demo) => {
    if (demo || works.length <= 3) return { value: lexical.slice(0, 3), model: "demo" };
    const r = await pickBestWorks(offer.brief, works.map((w) => ({ id: w.id, title: w.title, tags: w.tags })));
    const valid = r.work_ids.filter((id) => works.some((w) => w.id === id));
    return { value: (valid.length ? valid : lexical).slice(0, 3), model: MODELS.claude };
  });
  return value;
}

/** Everything the business sees on /takliflar/[id] (spec §4.8): responses with percent, reasons and the AI summary. */
export async function buildResponses(viewer: Profile, offer: Offer): Promise<{ responses: ResponseDTO[]; summary: ResponsesSummary | null }> {
  const repo = getRepo();
  const apps = await repo.listApplications({ offerId: offer.id });
  if (!apps.length) return { responses: [], summary: null };
  const [profiles, matches, cards] = await Promise.all([
    repo.listProfiles(apps.map((a) => a.designer_id)),
    repo.listOfferMatches({ offerId: offer.id }),
    toWorkCards((await Promise.all([...new Set(apps.flatMap((a) => a.work_ids))].map((id) => repo.getWork(id)))).filter((w): w is NonNullable<typeof w> => !!w)),
  ]);
  const pmap = new Map(profiles.map((p) => [p.id, p]));
  const mmap = new Map(matches.map((m) => [m.designer_id, m]));
  const cmap = new Map(cards.map((c) => [c.id, c]));
  const kw = offer.tags ? keywordsFromTags(offer.tags) : [];

  // applicants the matcher did not pre-score: score their attached works, explain in one batch
  const missing = apps.filter((a) => !mmap.has(a.designer_id) && pmap.has(a.designer_id));
  const computed = new Map(
    rankCandidates(
      aggregate(
        missing.flatMap((a) => a.work_ids.map((id) => ({ work_id: id, owner_id: a.designer_id, sim: cmap.get(id) ? scoreWork(cmap.get(id)!, kw) : 0 }))),
        new Map(missing.map((a) => [a.designer_id, pmap.get(a.designer_id)!.open_to])),
        offer.type,
      ),
      offer.type,
    ).map((c) => [c.designer_id, c.percent]),
  );
  const reasons = missing.length
    ? await explain(
        viewer,
        offer.title_uz,
        kw,
        missing.map((a) => {
          const p = pmap.get(a.designer_id)!;
          return { id: p.id, city: p.city, open_to: p.open_to, style_summary: null, works: a.work_ids.map((id) => cmap.get(id)).filter(Boolean).map((w) => ({ title: w!.title, tags: w!.tags, tags_uz: w!.tags_uz })) };
        }),
      )
    : new Map();

  const responses: ResponseDTO[] = apps
    .filter((a) => pmap.has(a.designer_id))
    .map((a) => {
      const p = pmap.get(a.designer_id)!;
      const m = mmap.get(a.designer_id);
      const ex = reasons.get(p.id);
      return {
        application: a,
        designer: { id: p.id, handle: p.handle, full_name: p.full_name, avatar_url: p.avatar_url, city: p.city, grad_year: p.grad_year, open_to: p.open_to },
        works: a.work_ids.map((id) => cmap.get(id)).filter((w): w is WorkCardDTO => !!w),
        score: m ? m.score : ex ? applyAdjustment(computed.get(p.id) ?? 55, ex.score_adj) : (computed.get(p.id) ?? 55),
        why_uz: m?.why_uz ?? ex?.why_uz ?? null,
      };
    })
    .sort((a, b) => b.score - a.score);

  const key = `${offer.id}:${apps.map((a) => a.id).sort().join(",")}`;
  let summary = summaryCache.get(key) ?? null;
  if (!summary) {
    try {
      const facts = responses.map((r) => ({
        id: r.application.id,
        first_name: r.designer.full_name.split(" ")[0],
        score: r.score,
        price_uzs: r.application.price_uzs,
        days: r.application.days,
        ethno: r.works.some((w) => w.tags?.style.includes("ethno")),
      }));
      summary = (
        await runAiJob({ profile: viewer, work: null, task: "summarize", cost: 0 }, async (demo) =>
          demo
            ? { value: await demoSummarizeResponses(facts), model: "demo" }
            : { value: await summarizeResponses(offer.brief, responses.slice(0, 8).map((r) => ({ id: r.application.id, name: r.designer.full_name, price_uzs: r.application.price_uzs, days: r.application.days, message: r.application.message_uz, why: r.why_uz, score: r.score }))), model: MODELS.claude },
        )
      ).value;
      summaryCache.set(key, summary);
    } catch {
      summary = null;
    }
  }
  return { responses, summary };
}
