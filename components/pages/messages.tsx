"use client";
/** Client views: messages list and a conversation (Design v2). */
import { MessageCircle } from "lucide-react";
import { ChatView } from "@/components/chat/chat-view";
import { ConversationList } from "@/components/chat/conversation-list";
import { PageData } from "@/components/page-data";
import { EmptyState } from "@/components/ui/ml";
import { supabaseEnabled } from "@/lib/supabase/env";

export function MessagesPage() {
  return (
    <PageData name="messages">
      {({ items }) => (
        <div className="page-rise mx-auto grid h-[calc(100dvh-116px)] w-full max-w-[1280px] gap-4 md:grid-cols-[340px_1fr]">
          <section className="ml-card flex flex-col overflow-hidden" aria-labelledby="chats-h">
            <div className="border-b border-line px-5 py-3.5">
              <h1 id="chats-h" className="serif text-[22px]">
                Xabarlar
              </h1>
            </div>
            <div className="flex-1 overflow-y-auto">
              <ConversationList items={items} />
            </div>
          </section>
          <div className="ml-card hidden items-center justify-center p-8 md:flex">
            <EmptyState
              title="Suhbatni tanlang"
              text="Chap ro'yxatdan suhbatni oching yoki katalogdan dizayner va bizneslarga yozing."
              icon={<MessageCircle className="size-5" strokeWidth={1.7} />}
              className="border-0 bg-transparent"
            />
          </div>
        </div>
      )}
    </PageData>
  );
}

export function ChatPage() {
  return (
    <PageData name="chat" route="/xabarlar/[id]">
      {({ id, meId, items, title, initial, myWorks }) => (
        <div className="page-rise mx-auto grid h-[calc(100dvh-116px)] w-full max-w-[1280px] gap-4 md:grid-cols-[340px_1fr]">
          <section className="ml-card hidden flex-col overflow-hidden md:flex" aria-label="Suhbatlar ro'yxati">
            <div className="border-b border-line px-5 py-3.5">
              <h2 className="serif text-[22px]">Xabarlar</h2>
            </div>
            <div className="flex-1 overflow-y-auto">
              <ConversationList items={items} activeId={id} />
            </div>
          </section>
          <section className="ml-card flex min-h-0 flex-col overflow-hidden bg-ivory" aria-labelledby="chat-h">
            <div className="border-b border-line bg-white px-5 py-3.5">
              <h1 id="chat-h" className="serif text-[20px]">
                {title}
              </h1>
            </div>
            <ChatView key={id} conversationId={id} meId={meId} initial={initial} myWorks={myWorks} realtime={supabaseEnabled()} />
          </section>
        </div>
      )}
    </PageData>
  );
}
