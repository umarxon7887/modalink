import "server-only";
import { explainMatches } from "@/lib/ai/claude";
import { isDemoMode, MODELS } from "@/lib/ai/config";
import { demoExplainMatches } from "@/lib/ai/demo";
import { embedText } from "@/lib/ai/embed";
import { runAiJob } from "@/lib/ai/run";
import { getRepo } from "@/lib/data";
import { toWorkCards } from "@/lib/data/dto";
import type { Profile, Work, WorkCardDTO } from "@/lib/data/types";
import { aggregate, applyAdjustment, queryHash, rankCandidates, toPercent } from "@/lib/matching";
import { TtlCache } from "@/lib/rate-limit";
import type { ExplainCandidate, MatchExplanation, OfferTags } from "@/lib/schemas/platform";

/** One "nega mos" engine for Katalog, offers and the fair (platform spec §2, §5.1). */

export interface DesignerMatch {
  designer: Pick<Profile, "id" | "handle" | "full_name" | "avatar_url" | "city" | "open_to" | "grad_year" | "style_summary"> & Partial<Pick<Profile, "specialties" | "follower_count">>;
  score: number;
  /** true when listed without a query (no AI percent / reason) */
  browse?: boolean;
  why_uz: string | null;
  works: WorkCardDTO[];
}

const explainCache = new TtlCache<MatchExplanation[]>(10 * 60_000);

export function keywordsFromTags(t: Pick<OfferTags, "keywords" | "style" | "garment_type" | "fabric" | "season">): string[] {
  return [...new Set([...t.keywords, ...t.style, t.garment_type, ...t.fabric, ...t.season].filter(Boolean).map((x) => x.toLowerCase()))];
}

const styleLine = (p: Profile) => (p.style_summary?.styles.length ? p.style_summary.styles.map((s) => `${s.name} ${s.share}%`).join(", ") : null);

/** Explanations for up to 12 candidates; cached by query_hash for 10 minutes. Never throws: no reason → null. */
export async function explain(profile: Profile | null, queryText: string, keywordsEn: string[], cands: ExplainCandidate[], audience: "business" | "designer" = "business"): Promise<Map<string, MatchExplanation>> {
  if (!cands.length) return new Map();
  const key = queryHash(`${audience}|${queryText}|${keywordsEn.join(",")}|${cands.map((c) => c.id).join(",")}`);
  let items = explainCache.get(key);
  if (!items) {
    try {
      const run = async (demo: boolean) =>
        demo ? { value: await demoExplainMatches(keywordsEn, cands, audience), model: "demo" } : { value: await explainMatches(queryText, cands, audience), model: MODELS.claude };
      items = profile ? (await runAiJob({ profile, work: null, task: "match", cost: 1 }, run)).value : (await run(isDemoMode())).value;
      explainCache.set(key, items);
    } catch (e) {
      console.warn("[explain] failed:", e instanceof Error ? e.message : e);
      items = [];
    }
  }
  return new Map(items.map((i) => [i.id, i]));
}

async function worksByIds(ids: string[]): Promise<Work[]> {
  const repo = getRepo();
  const rows = await Promise.all([...new Set(ids)].map((id) => repo.getWork(id)));
  return rows.filter((w): w is Work => !!w);
}

/** Designers for a brief or query: vector/lexical candidates → aggregate → percent → Claude reasons for the top N. */
export async function matchDesigners(args: {
  profile: Profile | null;
  queryText: string;
  keywordsEn: string[];
  filters?: { garment_type?: string; city?: string };
  offerType?: string | null;
  limit?: number;
  withReasons?: boolean;
}): Promise<DesignerMatch[]> {
  const repo = getRepo();
  const limit = args.limit ?? 12;
  const embedding = await embedText(args.keywordsEn.join(", "));
  const sims = await repo.workSims({ embedding, keywordsEn: args.keywordsEn, filters: args.filters ?? {}, limit: 60 });
  const profiles = await repo.listProfiles([...new Set(sims.map((s) => s.owner_id))]);
  const pmap = new Map(profiles.map((p) => [p.id, p]));
  const ranked = rankCandidates(
    aggregate(sims, new Map(profiles.map((p) => [p.id, p.open_to])), args.offerType ?? null),
    args.offerType ?? null,
  )
    .filter((c) => pmap.has(c.designer_id))
    .slice(0, limit);
  const cards = await toWorkCards(await worksByIds(ranked.flatMap((r) => r.work_ids)));
  const cmap = new Map(cards.map((c) => [c.id, c]));
  const reasons = args.withReasons === false
    ? new Map<string, MatchExplanation>()
    : await explain(
        args.profile,
        args.queryText,
        args.keywordsEn,
        ranked.map((r) => {
          const p = pmap.get(r.designer_id)!;
          return { id: p.id, city: p.city, open_to: p.open_to, style_summary: styleLine(p), works: r.work_ids.map((id) => cmap.get(id)).filter(Boolean).map((w) => ({ title: w!.title, tags: w!.tags, tags_uz: w!.tags_uz })) };
        }),
      );
  return ranked
    .map((r) => {
      const p = pmap.get(r.designer_id)!;
      const ex = reasons.get(p.id);
      return {
        designer: { id: p.id, handle: p.handle, full_name: p.full_name, avatar_url: p.avatar_url, city: p.city, open_to: p.open_to, grad_year: p.grad_year, style_summary: p.style_summary },
        score: ex ? applyAdjustment(r.percent, ex.score_adj) : r.percent,
        why_uz: ex?.why_uz ?? null,
        works: r.work_ids.map((id) => cmap.get(id)).filter((w): w is WorkCardDTO => !!w),
      };
    })
    .sort((a, b) => b.score - a.score);
}

/** Katalog works mode: percent per work + reasons for the first 12 (spec §4.2). */
export async function explainWorks(profile: Profile | null, queryText: string, keywordsEn: string[], works: (WorkCardDTO & { sim?: number })[]) {
  const top = works.slice(0, 12);
  const reasons = await explain(
    profile,
    queryText,
    keywordsEn,
    top.map((w) => ({ id: w.id, city: w.owner?.city ?? null, open_to: [], style_summary: null, works: [{ title: w.title, tags: w.tags, tags_uz: w.tags_uz }] })),
  );
  return works.map((w, i) => {
    if (i >= 12) return { ...w, score: null, why_uz: null };
    const base = toPercent(w.sim ?? 0);
    const ex = reasons.get(w.id);
    return { ...w, score: ex ? applyAdjustment(base, ex.score_adj) : base, why_uz: ex?.why_uz ?? null };
  });
}
