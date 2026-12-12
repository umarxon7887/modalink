"use client";
import { motion } from "framer-motion";
import { FileText, Paperclip, Send } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { Avatar } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { formatUzs } from "@/lib/brief-parse";
import { createClient } from "@/lib/supabase/client";
import { cn, formatDate } from "@/lib/utils";

export interface ChatWork {
  id: string;
  slug: string | null;
  title: string;
  cover_url: string | null;
}

export interface ChatMessage {
  id: string;
  sender_id: string | null;
  kind: "text" | "work" | "brief" | "ai" | "system";
  body: string | null;
  payload: Record<string, unknown> | null;
  created_at: string;
  sender: { id: string; full_name: string; avatar_url: string | null; handle: string } | null;
  works: ChatWork[];
}

const time = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 5 * 3600_000);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
};

/** Spec §8 WorkAttachment: an attached published work as a card. */
export function WorkAttachment({ w }: { w: ChatWork }) {
  return (
    <Link href={w.slug ? `/w/${w.slug}` : "#"} className="flex w-56 items-center gap-2 rounded-[12px] border border-separator bg-surface p-1.5 hover:shadow-card" data-testid="work-attachment">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={w.cover_url ?? ""} alt="" className="size-12 shrink-0 rounded-[8px] bg-canvas object-cover" />
      <span className="min-w-0 flex-1 truncate text-footnote font-medium text-ink">{w.title}</span>
    </Link>
  );
}

type BriefPayload = { title_uz?: string; description_uz?: string; deliverables_uz?: string; budget_uzs?: number | null; deadline?: string | null };

/** Spec §8 MessageBubble: own messages right, others left; system messages centered; brief as a card. */
export function MessageBubble({ m, mine }: { m: ChatMessage; mine: boolean }) {
  if (m.kind === "system") return <p className="mx-auto max-w-[80%] rounded-full border border-separator bg-surface px-3 py-1 text-center text-footnote text-ink">{m.body}</p>;
  const brief = m.kind === "brief" ? ((m.payload?.brief as BriefPayload | undefined) ?? null) : null;
  return (
    <div className={cn("flex items-end gap-2", mine && "flex-row-reverse")}>
      {!mine && m.sender && <Avatar name={m.sender.full_name} src={m.sender.avatar_url} size={28} />}
      <div className={cn("flex max-w-[75%] flex-col gap-1.5", mine ? "items-end" : "items-start")}>
        {brief && (
          <div className="w-72 rounded-[14px] border border-separator bg-surface p-3 text-left shadow-card" data-testid="brief-card">
            <p className="flex items-center gap-1.5 text-footnote font-semibold text-muted">
              <FileText className="size-3.5" strokeWidth={1.75} aria-hidden /> Brief
            </p>
            <p className="mt-1 text-subhead font-semibold">{brief.title_uz}</p>
            {brief.deliverables_uz && <p className="mt-1 text-footnote">{brief.deliverables_uz}</p>}
            <p className="mt-1 text-footnote text-muted">
              {formatUzs(brief.budget_uzs ?? null)} · {brief.deadline ? formatDate(brief.deadline) : "muddat kelishiladi"}
            </p>
          </div>
        )}
        {m.body && <p className={cn("whitespace-pre-wrap break-words rounded-[18px] px-3.5 py-2 text-subhead", mine ? "bg-primary text-white" : "bg-surface text-ink shadow-sm")}>{m.body}</p>}
        {m.works.map((w) => (
          <WorkAttachment key={w.id} w={w} />
        ))}
        <span className="text-[13px] text-muted">{time(m.created_at)}</span>
      </div>
    </div>
  );
}

/**
 * Spec §8 ChatView (also used by idea rooms). New messages arrive by polling every 3 s; in Supabase mode a
 * Realtime postgres_changes subscription triggers an immediate fetch (spec §4.4).
 */
export function ChatView({ conversationId, meId, initial, myWorks, canWrite = true, realtime = false }: { conversationId: string; meId: string; initial: ChatMessage[]; myWorks: ChatWork[]; canWrite?: boolean; realtime?: boolean }) {
  const [messages, setMessages] = useState(initial);
  const [text, setText] = useState("");
  const [attach, setAttach] = useState<string[]>([]);
  const [picker, setPicker] = useState(false);
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const lastAt = useRef(initial.at(-1)?.created_at ?? new Date(0).toISOString());

  const fetchNew = useCallback(async () => {
    const res = await fetch(`/api/conversations/${conversationId}/messages?after=${encodeURIComponent(lastAt.current)}`);
    if (!res.ok) return;
    const { messages: fresh } = (await res.json()) as { messages: ChatMessage[] };
    if (!fresh.length) return;
    lastAt.current = fresh.at(-1)!.created_at;
    setMessages((xs) => {
      const seen = new Set(xs.map((x) => x.id));
      return [...xs, ...fresh.filter((f) => !seen.has(f.id))];
    });
  }, [conversationId]);

  useEffect(() => {
    const t = setInterval(fetchNew, 3000);
    let cleanup = () => undefined as void;
    if (realtime) {
      const sb = createClient();
      const ch = sb
        .channel(`messages:${conversationId}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` }, () => void fetchNew())
        .subscribe();
      cleanup = () => void sb.removeChannel(ch);
    }
    return () => {
      clearInterval(t);
      cleanup();
    };
  }, [conversationId, fetchNew, realtime]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    if (!text.trim() && !attach.length) return;
    setSending(true);
    const res = await fetch(`/api/conversations/${conversationId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: text.trim() || undefined, work_ids: attach.length ? attach : undefined }),
    });
    const data = await res.json().catch(() => ({}));
    setSending(false);
    if (!res.ok) return toast.error(data.error?.message_uz ?? "Xabar yuborilmadi");
    lastAt.current = data.message.created_at;
    setMessages((xs) => [...xs, data.message]);
    setText("");
    setAttach([]);
    setPicker(false);
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite" aria-label="Xabarlar" data-testid="messages">
        {messages.length === 0 && <p className="py-10 text-center text-subhead text-muted">Hali xabar yo&apos;q. Birinchi bo&apos;lib yozing.</p>}
        {messages.map((m) => (
          <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <MessageBubble m={m} mine={m.sender_id === meId} />
          </motion.div>
        ))}
        <div ref={endRef} />
      </div>
      {canWrite && (
        <form onSubmit={send} className="relative border-t border-separator bg-surface/80 p-3">
          {attach.length > 0 && <p className="mb-2 text-footnote text-muted">{attach.length} ta ish biriktirildi</p>}
          {picker && (
            <div className="absolute bottom-full left-3 mb-2 grid max-h-72 w-80 grid-cols-3 gap-2 overflow-y-auto rounded-card bg-surface p-3 shadow-pop" role="dialog" aria-label="Ish biriktirish">
              {myWorks.length ? (
                myWorks.map((w) => (
                  <label key={w.id} className={cn("cursor-pointer overflow-hidden rounded-[10px] border-2", attach.includes(w.id) ? "border-primary" : "border-transparent")}>
                    <input type="checkbox" className="sr-only" aria-label={w.title} checked={attach.includes(w.id)} onChange={() => setAttach((a) => (a.includes(w.id) ? a.filter((x) => x !== w.id) : [...a, w.id].slice(-4)))} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={w.cover_url ?? ""} alt="" className="aspect-square w-full bg-canvas object-cover" />
                  </label>
                ))
              ) : (
                <p className="col-span-3 text-footnote text-muted">Nashr qilingan ishingiz yo&apos;q.</p>
              )}
            </div>
          )}
          <div className="flex items-end gap-2">
            <IconButton label="Ish biriktirish" active={picker} onClick={() => setPicker((p) => !p)}>
              <Paperclip className="size-5" strokeWidth={1.75} />
            </IconButton>
            <textarea
              aria-label="Xabar matni"
              rows={1}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
              placeholder="Xabar yozing…"
              className="max-h-32 min-h-10 flex-1 resize-none rounded-input border border-border-input/50 bg-surface px-3 py-2 text-subhead focus:border-primary focus:outline-none"
            />
            <Button type="submit" variant="primary" loading={sending} disabled={!text.trim() && !attach.length} aria-label="Yuborish">
              <Send className="size-4" strokeWidth={1.75} aria-hidden /> Yuborish
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
