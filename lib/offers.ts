import "server-only";
import { ApiError } from "@/lib/api-error";
import { getRepo } from "@/lib/data";
import type { Offer, Organization } from "@/lib/data/types";

export type OfferCardDTO = Offer & { org: Pick<Organization, "id" | "slug" | "name" | "city" | "logo_url" | "verified"> | null };

export async function withOrgs(offers: Offer[]): Promise<OfferCardDTO[]> {
  const orgs = await getRepo().listOrgs([...new Set(offers.map((o) => o.org_id))]);
  const m = new Map(orgs.map((o) => [o.id, o]));
  return offers.map((o) => {
    const org = m.get(o.org_id);
    const { embedding: _e, ...rest } = o;
    return { ...rest, org: org ? { id: org.id, slug: org.slug, name: org.name, city: org.city, logo_url: org.logo_url, verified: org.verified } : null };
  });
}

/** Load an offer the signed-in member's organization owns. */
export async function loadOrgOffer(offerId: string, orgId: string): Promise<Offer> {
  const offer = await getRepo().getOffer(offerId);
  if (!offer || offer.org_id !== orgId) throw new ApiError("not_found", "Taklif topilmadi.");
  return offer;
}
