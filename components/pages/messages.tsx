"use client";
/** Client views: messages list and a conversation (formerly server pages). */
import { ChatView } from "@/components/chat/chat-view";
import { ConversationList } from "@/components/chat/conversation-list";
import { PageData } from "@/components/page-data";
import { supabaseEnabled } from "@/lib/supabase/env";

export function MessagesPage() {
  return (
    <PageData name="messages">
      {({ items }) => (
        <div className="mx-auto grid h-[calc(100dvh-57px)] w-full max-w-[1200px] gap-4 p-4 md:grid-cols-[340px_1fr] md:p-6">
          <section className="overflow-y-auto rounded-card bg-surface shadow-card" aria-labelledby="chats-h">
            <h1 id="chats-h" className="border-b border-separator px-4 py-3 text-title2">Xabarlar</h1>
            <ConversationList items={items} />
          </section>
          <div className="hidden items-center justify-center rounded-card bg-surface text-subhead text-muted shadow-card md:flex">Suhbatni tanlang.</div>
        </div>
      )}
    </PageData>
  );
}

export function ChatPage() {
  return (
    <PageData name="chat" route="/xabarlar/[id]">
      {({ id, meId, items, title, initial, myWorks }) => (
        <div className="mx-auto grid h-[calc(100dvh-57px)] w-full max-w-[1200px] gap-4 p-4 md:grid-cols-[340px_1fr] md:p-6">
          <section className="hidden overflow-y-auto rounded-card bg-surface shadow-card md:block" aria-label="Suhbatlar ro'yxati">
            <h2 className="border-b border-separator px-4 py-3 text-title2">Xabarlar</h2>
            <ConversationList items={items} activeId={id} />
          </section>
          <section className="flex min-h-0 flex-col overflow-hidden rounded-card bg-bg shadow-card" aria-labelledby="chat-h">
            <h1 id="chat-h" className="border-b border-separator bg-surface px-4 py-3 text-headline">{title}</h1>
            <ChatView key={id} conversationId={id} meId={meId} initial={initial} myWorks={myWorks} realtime={supabaseEnabled()} />
          </section>
        </div>
      )}
    </PageData>
  );
}
