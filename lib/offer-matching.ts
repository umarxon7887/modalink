import "server-only";
import type { Offer, Profile } from "@/lib/data/types";
import { keywordsFromTags, matchDesigners } from "@/lib/match-service";
import type { Brief, OfferTags } from "@/lib/schemas/platform";
import { CITIES } from "@/lib/tags-dict";

/** Filters for an offer: garment type always; city only when the job is not remote (spec §5.1). */
export function offerFilters(brief: Brief, tags: OfferTags) {
  const city = CITIES.find((c) => c.toLowerCase() === brief.location_uz.trim().toLowerCase());
  return { garment_type: tags.garment_type || undefined, ...(city ? { city } : {}) };
}

export function briefQueryText(brief: Brief) {
  return `${brief.title_uz}. ${brief.deliverables_uz} ${brief.description_uz}`.slice(0, 1200);
}

export async function matchesForBrief(profile: Profile, brief: Brief, tags: OfferTags, withReasons: boolean) {
  const keywordsEn = keywordsFromTags(tags);
  let res = await matchDesigners({ profile, queryText: briefQueryText(brief), keywordsEn, filters: offerFilters(brief, tags), offerType: brief.type, withReasons });
  // a strict city or garment filter may leave too few designers; widen once
  if (res.length < 3) res = await matchDesigners({ profile, queryText: briefQueryText(brief), keywordsEn, filters: {}, offerType: brief.type, withReasons });
  return res;
}

export const offerKeywords = (o: Offer) => (o.tags ? keywordsFromTags(o.tags) : []);
