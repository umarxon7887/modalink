import "server-only";
import { suggestPrice } from "@/lib/ai/claude";
import { demoDelay } from "@/lib/ai/demo";
import { runAiJob } from "@/lib/ai/run";
import { getRepo } from "@/lib/data";
import type { Profile } from "@/lib/data/types";
import { formatUzs } from "@/lib/brief-parse";
import { marketBaseline, type PriceRef } from "@/lib/price-suggest";
import type { PriceAdvice } from "@/lib/schemas/platform";

/** Comparable prices: other designers' services + responses to offers (price and days the designer proposed). */
async function marketRefs(viewerId: string): Promise<PriceRef[]> {
  const repo = getRepo();
  const designers = await repo.listDesigners(200);
  const refs: PriceRef[] = designers.filter((d) => d.id !== viewerId).flatMap((d) => d.services ?? []).map((s) => ({ title: s.title_uz, price_from: s.price_from, price_to: s.price_to, days: s.days }));
  const offers = await repo.listOffers({});
  const titles = new Map(offers.map((o) => [o.id, o.title_uz]));
  for (const o of offers.slice(0, 40)) {
    for (const a of await repo.listApplications({ offerId: o.id })) {
      if (a.price_uzs && a.designer_id !== viewerId) refs.push({ title: titles.get(a.offer_id) ?? "", price_from: a.price_uzs, price_to: a.price_uzs, days: a.days });
    }
  }
  return refs;
}

export async function priceAdvice(viewer: Profile, service: string): Promise<PriceAdvice> {
  const refs = await marketRefs(viewer.id);
  const base = marketBaseline(service, refs);
  const { value } = await runAiJob<PriceAdvice>({ profile: viewer, work: null, task: "price", cost: 0 }, async (demo) => {
    if (demo) {
      await demoDelay();
      const why_uz = base.basis_count
        ? `Platformadagi ${base.basis_count} ta o'xshash xizmat va javob narxlarining o'rta qismi: ${formatUzs(base.price_from)} – ${formatUzs(base.price_to)}, odatda ${base.days} kun.`
        : `Platformada o'xshash narx hali yo'q, boshlang'ich dizayner uchun o'rtacha narx taklif qilindi.`;
      return { value: { price_from: base.price_from, price_to: base.price_to, days: base.days, why_uz }, model: "demo" };
    }
    const ai = await suggestPrice({
      service,
      baseline: base,
      refs: refs.slice(0, 30),
      designer: { city: viewer.city, grad_year: viewer.grad_year, style: viewer.style_summary?.styles.slice(0, 3).map((s) => s.name) ?? [] },
    });
    // Keep the model honest: never stray far from the market baseline.
    const clamp = (n: number) => Math.round(Math.min(base.price_to * 2, Math.max(base.price_from * 0.5, n)) / 100_000) * 100_000;
    const from = clamp(Math.min(ai.price_from, ai.price_to));
    const to = Math.max(from, clamp(Math.max(ai.price_from, ai.price_to)));
    return { value: { price_from: from, price_to: to, days: Math.min(365, Math.max(1, ai.days)), why_uz: ai.why_uz }, model: "claude" };
  });
  return value;
}
