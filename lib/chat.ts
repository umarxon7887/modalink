import "server-only";
import { ApiError } from "@/lib/api-error";
import { getRepo } from "@/lib/data";
import type { Conversation, Message, Profile } from "@/lib/data/types";
import { notifyMany } from "@/lib/notify";

/** 1:1 chat between two profiles: returns the existing conversation or creates one (spec §7). */
export async function openDirect(a: string, b: string): Promise<{ conversation: Conversation; created: boolean }> {
  if (a === b) throw new ApiError("validation", "O'zingiz bilan suhbat ochib bo'lmaydi.");
  const repo = getRepo();
  const existing = await repo.findDirect(a, b);
  if (existing) return { conversation: existing, created: false };
  const conversation = await repo.createConversation({ kind: "direct", slug: null, title_uz: null, description_uz: null, offer_id: null, pinned: null, created_by: a }, [a, b]);
  return { conversation, created: true };
}

/** Only members read or write; rooms require joining first (spec §10 security). */
export async function requireMember(conversationId: string, userId: string): Promise<Conversation> {
  const repo = getRepo();
  const c = await repo.getConversation(conversationId);
  if (!c) throw new ApiError("not_found", "Suhbat topilmadi.");
  const members = await repo.listConversationMembers(conversationId);
  if (!members.some((m) => m.user_id === userId)) throw new ApiError("forbidden", c.kind === "room" ? "Avval xonaga qo'shiling." : "Bu suhbat sizga tegishli emas.");
  return c;
}

export async function sendMessage(c: Conversation, sender: Profile | null, m: Pick<Message, "kind" | "body" | "work_ids" | "payload">): Promise<Message> {
  const repo = getRepo();
  if (m.work_ids?.length && sender) {
    const works = await Promise.all(m.work_ids.map((id) => repo.getWork(id)));
    if (works.some((w) => !w || w.owner_id !== sender.id || w.status !== "published")) throw new ApiError("validation", "Faqat o'zingizning nashr qilingan ishlaringizni biriktiring.");
  }
  const msg = await repo.addMessage({ conversation_id: c.id, sender_id: sender?.id ?? null, ...m });
  if (c.kind === "direct" && sender) {
    const members = await repo.listConversationMembers(c.id);
    await notifyMany(
      members
        .filter((x) => x.user_id !== sender.id)
        .map((x) => ({
          user_id: x.user_id,
          kind: "message" as const,
          title_uz: `${sender.full_name}: yangi xabar`,
          body_uz: (m.body ?? (m.kind === "brief" ? "Brief yubordi" : "Ish biriktirdi")).slice(0, 140),
          href: `/xabarlar/${c.id}`,
        })),
    );
  }
  return msg;
}

export interface ConversationListItem {
  id: string;
  kind: Conversation["kind"];
  title: string;
  avatar_name: string;
  avatar_url: string | null;
  last: string | null;
  last_at: string | null;
  unread: number;
}

export async function conversationsFor(userId: string, kinds: Conversation["kind"][] = ["direct", "offer"]): Promise<ConversationListItem[]> {
  const repo = getRepo();
  const mems = await repo.listMemberships2(userId);
  const convs = (await repo.listConversations(mems.map((m) => m.conversation_id))).filter((c) => kinds.includes(c.kind));
  const [unread, lasts] = await Promise.all([repo.unreadCounts(userId), repo.lastMessages(convs.map((c) => c.id))]);
  const others = new Map<string, string>();
  for (const c of convs.filter((x) => x.kind === "direct")) {
    const m = (await repo.listConversationMembers(c.id)).find((x) => x.user_id !== userId);
    if (m) others.set(c.id, m.user_id);
  }
  const profiles = new Map((await repo.listProfiles([...new Set(others.values())])).map((p) => [p.id, p]));
  return convs
    .map((c) => {
      const p = profiles.get(others.get(c.id) ?? "");
      const last = lasts.get(c.id);
      const title = c.kind === "room" ? `# ${c.slug}` : (p?.full_name ?? c.title_uz ?? "Suhbat");
      return {
        id: c.id,
        kind: c.kind,
        title,
        avatar_name: p?.full_name ?? title,
        avatar_url: p?.avatar_url ?? null,
        last: last ? (last.body ?? (last.kind === "brief" ? "Brief" : last.kind === "work" ? "Ish biriktirildi" : "")) : null,
        last_at: last?.created_at ?? c.created_at,
        unread: unread.get(c.id) ?? 0,
      };
    })
    .sort((a, b) => (b.last_at ?? "").localeCompare(a.last_at ?? ""));
}
