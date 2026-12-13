import { z } from "zod";
import { handle, parseJson, requireMyOrg } from "@/lib/api";
import { matchesForBrief } from "@/lib/offer-matching";
import { Brief, OfferTags } from "@/lib/schemas/platform";

/** POST /api/offers/preview-matches — live "AI N ta mos dizayner topdi" for an unsaved brief (decisions #21). Not stored. */
export const POST = handle(async (req: Request) => {
  const { profile } = await requireMyOrg();
  const { brief, tags } = await parseJson(req, z.object({ brief: Brief, tags: OfferTags }));
  const matches = await matchesForBrief(profile, brief, tags, false);
  return Response.json({
    count: matches.length,
    designers: matches.map((m) => ({
      id: m.designer.id,
      full_name: m.designer.full_name,
      avatar_url: m.designer.avatar_url,
      score: m.score,
      // design v2 composer: mini-portfolio + "nega mos" reason per designer
      handle: m.designer.handle,
      city: m.designer.city,
      why_uz: m.why_uz,
      works: m.works.slice(0, 3).map((w) => ({ id: w.id, slug: w.slug, title: w.title, cover_url: w.cover_url })),
    })),
  });
});
