import type { Metadata } from "next";
import { ConversationList } from "@/components/chat/conversation-list";
import { conversationsFor } from "@/lib/chat";
import { requireProfilePage } from "@/lib/data/session";

export const metadata: Metadata = { title: "Xabarlar" };

export default async function MessagesPage() {
  const me = await requireProfilePage("/xabarlar");
  const items = await conversationsFor(me.id);
  return (
    <div className="mx-auto grid h-[calc(100dvh-57px)] w-full max-w-[1200px] gap-4 p-4 md:grid-cols-[340px_1fr] md:p-6">
      <section className="overflow-y-auto rounded-card bg-surface shadow-card" aria-labelledby="chats-h">
        <h1 id="chats-h" className="border-b border-separator px-4 py-3 text-title2">Xabarlar</h1>
        <ConversationList items={items} />
      </section>
      <div className="hidden items-center justify-center rounded-card bg-surface text-subhead text-muted shadow-card md:flex">Suhbatni tanlang.</div>
    </div>
  );
}
