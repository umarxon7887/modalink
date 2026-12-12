import "server-only";
import { openDirect, sendMessage } from "@/lib/chat";
import { getRepo } from "@/lib/data";
import type { Application, Offer, Organization, Profile } from "@/lib/data/types";

/** "Tanlandi" → offer in progress + a direct chat with a system message (spec §4.8). Returns the conversation id. */
export async function onSelected(args: { actor: Profile; org: Organization; offer: Offer; application: Application }): Promise<string> {
  if (args.offer.status === "open" && args.offer.type !== "contest") await getRepo().updateOffer(args.offer.id, { status: "in_progress" });
  const { conversation } = await openDirect(args.actor.id, args.application.designer_id);
  await sendMessage(conversation, null, {
    kind: "system",
    body: `${args.org.name} sizni "${args.offer.title_uz}" taklifi uchun tanladi. Shu yerda tafsilotlarni kelishib olishingiz mumkin.`,
    work_ids: null,
    payload: { offer_id: args.offer.id },
  });
  return conversation.id;
}
