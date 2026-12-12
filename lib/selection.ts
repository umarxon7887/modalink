import "server-only";
import { getRepo } from "@/lib/data";
import type { Application, Offer, Organization, Profile } from "@/lib/data/types";

/** "Tanlandi" → offer in progress (+ a direct conversation, wired in stage 5). Returns the conversation id. */
export async function onSelected(args: { actor: Profile; org: Organization; offer: Offer; application: Application }): Promise<string | null> {
  if (args.offer.status === "open" && args.offer.type !== "contest") await getRepo().updateOffer(args.offer.id, { status: "in_progress" });
  return null;
}
