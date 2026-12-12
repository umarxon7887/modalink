/**
 * Designer matching (platform spec §5.1). Pure functions, unit-tested.
 *   designer_score = 0.6 × max(sim) + 0.25 × mean(top-3 sim) + 0.15 × open_to_bonus
 *   percent        = round(55 + 45 × normalized_score)          → 55..100
 *   Claude score_adj ∈ [-10, +5] is applied after, then clamped to 55..100.
 * normalized_score: designer_score is already in [0, 1] (cosine / lexical similarities are),
 * so it is clamped, not min-max scaled — a weak best candidate must not show 100% (decisions #23).
 */

export interface WorkSim {
  work_id: string;
  owner_id: string;
  sim: number; // 0..1
}

export interface DesignerCandidate {
  designer_id: string;
  max_sim: number;
  mean_top3: number;
  open_bonus: 0 | 1;
  work_ids: string[]; // best first, up to 3
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

export function designerScore(c: Pick<DesignerCandidate, "max_sim" | "mean_top3" | "open_bonus">): number {
  return 0.6 * c.max_sim + 0.25 * c.mean_top3 + 0.15 * c.open_bonus;
}

export function toPercent(score: number): number {
  return Math.round(55 + 45 * clamp(score, 0, 1));
}

export function applyAdjustment(percent: number, adj: number): number {
  return clamp(Math.round(percent + clamp(Math.round(adj), -10, 5)), 55, 100);
}

/** Group work similarities by designer (top 3 works each). */
export function aggregate(sims: WorkSim[], openTo: Map<string, string[]>, offerType: string | null): DesignerCandidate[] {
  const by = new Map<string, WorkSim[]>();
  for (const s of sims) by.set(s.owner_id, [...(by.get(s.owner_id) ?? []), s]);
  const out: DesignerCandidate[] = [];
  for (const [designer_id, list] of by) {
    const top = list.sort((a, b) => b.sim - a.sim).slice(0, 3);
    out.push({
      designer_id,
      max_sim: top[0].sim,
      mean_top3: top.reduce((n, s) => n + s.sim, 0) / top.length,
      open_bonus: offerType && (openTo.get(designer_id) ?? []).includes(offerType) ? 1 : 0,
      work_ids: top.map((s) => s.work_id),
    });
  }
  return out;
}

/** Rank: designers open to the offer type first (spec: others fall to the end), then by score. */
export function rankCandidates(cands: DesignerCandidate[], offerType: string | null): (DesignerCandidate & { score: number; percent: number })[] {
  return cands
    .map((c) => ({ ...c, score: designerScore(c), percent: toPercent(designerScore(c)) }))
    .sort((a, b) => (offerType ? b.open_bonus - a.open_bonus : 0) || b.score - a.score);
}

/** Stable short hash for caching explanations by query (query_hash). */
export function queryHash(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
