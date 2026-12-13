"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { create } from "zustand";
import { Spark } from "@/components/ui/ml";
import { toast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api-client";
import { cn, formatDate } from "@/lib/utils";

interface Item {
  id: string;
  title_uz: string;
  body_uz: string | null;
  href: string | null;
  read_at: string | null;
  created_at: string;
}
interface NotifData {
  notifications: Item[];
  unread_messages: number;
}

/** Bell popover state shared by the top bar bell and the sidebar "Bildirishnomalar" item. */
export const useBell = create<{ open: boolean; set: (o: boolean) => void; toggle: () => void }>((set, get) => ({
  open: false,
  set: (open) => set({ open }),
  toggle: () => set({ open: !get().open }),
}));

const KEY = ["notifications"];

/** Polled every 15 s while signed in; new unread items pop a dark toast (realtime feel). */
export function useNotifications(enabled: boolean) {
  const { data } = useQuery({
    queryKey: KEY,
    enabled,
    refetchInterval: 15_000,
    queryFn: async (): Promise<NotifData | null> => {
      const res = await apiFetch("/api/notifications").catch(() => null);
      return res?.ok ? ((await res.json()) as NotifData) : null;
    },
  });
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!data) return;
    const unread = data.notifications.filter((n) => !n.read_at);
    if (seen.current) for (const n of unread) if (!seen.current.has(n.id)) toast.info(n.title_uz);
    seen.current = new Set(data.notifications.map((n) => n.id));
  }, [data]);
  const items = data?.notifications ?? [];
  return { items, unread: items.filter((i) => !i.read_at).length, unreadMessages: data?.unread_messages ?? 0 };
}

const iconBtn =
  "relative grid size-11 place-items-center rounded-button border border-line bg-white text-ink transition-[transform,background-color] hover:-translate-y-px hover:bg-ivory";

/** Top bar: messages link + bell with popover list (spec §8 NotificationBell). */
export function NotificationBell() {
  const router = useRouter();
  const qc = useQueryClient();
  const { items, unread, unreadMessages } = useNotifications(true);
  const { open, set, toggle } = useBell();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (!box.current?.contains(t) && !t.closest("[data-bell-toggle]")) set(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && set(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, set]);

  const patch = (fn: (i: Item) => Item) => qc.setQueryData<NotifData | null>(KEY, (d) => (d ? { ...d, notifications: d.notifications.map(fn) } : d));

  async function openItem(i: Item) {
    set(false);
    if (!i.read_at) {
      patch((x) => (x.id === i.id ? { ...x, read_at: new Date().toISOString() } : x));
      await apiFetch("/api/notifications/read", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: [i.id] }) }).catch(() => undefined);
    }
    if (i.href) router.push(i.href);
  }

  return (
    <div className="flex items-center gap-2.5" ref={box}>
      <Link href="/xabarlar" aria-label={`Xabarlar${unreadMessages ? `, ${unreadMessages} ta o'qilmagan` : ""}`} className={iconBtn}>
        <MessageCircle className="size-[19px]" strokeWidth={1.7} aria-hidden />
        {unreadMessages > 0 && <i className="ready-dot absolute right-[11px] top-[10px] size-2 rounded-full border-2 border-white bg-terracotta" aria-hidden />}
      </Link>
      <div className="relative">
        <button
          type="button"
          aria-label={`Bildirishnomalar${unread ? `, ${unread} ta yangi` : ""}`}
          aria-expanded={open}
          onClick={toggle}
          data-bell-toggle
          className={iconBtn}
          data-testid="bell"
        >
          <Bell className="size-[19px]" strokeWidth={1.7} aria-hidden />
          {unread > 0 && (
            <span className="absolute -right-1.5 -top-1.5 min-w-5 rounded-full border-2 border-ivory bg-terracotta px-1 text-center text-[11px] font-bold leading-4 text-white" aria-hidden data-testid="bell-count">
              {unread}
            </span>
          )}
        </button>
        {open && (
          <div role="dialog" aria-label="Bildirishnomalar" className="rise absolute right-0 top-[52px] z-50 w-[380px] max-w-[calc(100vw-24px)] overflow-hidden rounded-card border border-line bg-white shadow-pop">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <p className="serif text-[19px]">Bildirishnomalar</p>
              {unread > 0 && (
                <button
                  type="button"
                  className="text-[12.5px] font-bold text-violet-2 hover:underline"
                  onClick={async () => {
                    patch((x) => ({ ...x, read_at: x.read_at ?? new Date().toISOString() }));
                    await apiFetch("/api/notifications/read", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
                  }}
                >
                  Hammasini o&apos;qildi
                </button>
              )}
            </div>
            <ul className="max-h-[440px] overflow-y-auto">
              {items.length ? (
                items.map((i) => (
                  <li key={i.id}>
                    <button type="button" onClick={() => openItem(i)} className="flex w-full gap-3 px-5 py-3 text-left transition-colors hover:bg-ivory">
                      <span className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-[10px]", i.read_at ? "bg-ivory-2 text-grey-2" : "bg-violet-soft text-violet")}>
                        <Spark className="size-3.5" spin={!i.read_at} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn("block text-[13.5px]", i.read_at ? "font-semibold text-grey-1" : "font-bold text-ink")}>{i.title_uz}</span>
                        {i.body_uz && <span className="line-clamp-2 block text-[12.5px] text-grey-1">{i.body_uz}</span>}
                        <span className="block text-[12px] text-grey-2">{formatDate(i.created_at)}</span>
                      </span>
                    </button>
                  </li>
                ))
              ) : (
                <li className="px-5 py-10 text-center">
                  <p className="serif text-[19px]">Hozircha tinch</p>
                  <p className="mt-1 text-[13px] text-grey-1">Hozircha bildirishnoma yo&apos;q.</p>
                </li>
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
