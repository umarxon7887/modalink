import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChatView } from "@/components/chat/chat-view";
import { ConversationList } from "@/components/chat/conversation-list";
import { conversationsFor } from "@/lib/chat";
import { hydrateMessages } from "@/lib/chat-hydrate";
import { getRepo } from "@/lib/data";
import { toWorkCards } from "@/lib/data/dto";
import { requireProfilePage } from "@/lib/data/session";
import { supabaseEnabled } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Suhbat" };

export default async function ChatPage({ params }: PageProps<"/xabarlar/[id]">) {
  const { id } = await params;
  const me = await requireProfilePage(`/xabarlar/${id}`);
  const repo = getRepo();
  const c = await repo.getConversation(id);
  const members = c ? await repo.listConversationMembers(id) : [];
  if (!c || !members.some((m) => m.user_id === me.id)) notFound();
  await repo.markRead(id, me.id);
  const [items, initial, works] = await Promise.all([
    conversationsFor(me.id),
    repo.listMessages(id, { limit: 50 }).then(hydrateMessages),
    me.role === "designer" ? repo.listWorksByOwner(me.id, { publishedOnly: true }).then(toWorkCards) : Promise.resolve([]),
  ]);
  const title = items.find((x) => x.id === id)?.title ?? "Suhbat";
  return (
    <div className="mx-auto grid h-[calc(100dvh-57px)] w-full max-w-[1200px] gap-4 p-4 md:grid-cols-[340px_1fr] md:p-6">
      <section className="hidden overflow-y-auto rounded-card bg-surface shadow-card md:block" aria-label="Suhbatlar ro'yxati">
        <h2 className="border-b border-separator px-4 py-3 text-title2">Xabarlar</h2>
        <ConversationList items={items} activeId={id} />
      </section>
      <section className="flex min-h-0 flex-col overflow-hidden rounded-card bg-bg shadow-card" aria-labelledby="chat-h">
        <h1 id="chat-h" className="border-b border-separator bg-surface px-4 py-3 text-headline">{title}</h1>
        <ChatView
          conversationId={id}
          meId={me.id}
          initial={JSON.parse(JSON.stringify(initial))}
          myWorks={works.map((w) => ({ id: w.id, slug: w.slug, title: w.title, cover_url: w.cover_url }))}
          realtime={supabaseEnabled()}
        />
      </section>
    </div>
  );
}
