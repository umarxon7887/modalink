"use client";
import { apiFetch } from "@/lib/api-client";
import { Bell, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatDate } from "@/lib/utils";

interface Item {
  id: string;
  title_uz: string;
  body_uz: string | null;
  href: string | null;
  read_at: string | null;
  created_at: string;
}

/** Spec §8 NotificationBell: header bell with unread count and a popover list; messages link with unread total. */
export function NotificationBell() {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [unreadMsgs, setUnreadMsgs] = useState(0);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const res = await apiFetch("/api/notifications").catch(() => null);
    if (!res?.ok) return;
    const data = await res.json();
    setItems(data.notifications);
    setUnreadMsgs(data.unread_messages);
  }, []);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const t = setInterval(load, 15_000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const unread = items.filter((i) => !i.read_at).length;

  async function openItem(i: Item) {
    setOpen(false);
    if (!i.read_at) {
      setItems((xs) => xs.map((x) => (x.id === i.id ? { ...x, read_at: new Date().toISOString() } : x)));
      await apiFetch("/api/notifications/read", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: [i.id] }) }).catch(() => undefined);
    }
    if (i.href) router.push(i.href);
  }

  return (
    <div className="flex items-center gap-1" ref={box}>
      <Link href="/xabarlar" aria-label={`Xabarlar${unreadMsgs ? `, ${unreadMsgs} ta o'qilmagan` : ""}`} className="relative inline-flex size-9 items-center justify-center rounded-full hover:bg-black/[0.05]">
        <MessageCircle className="size-5" strokeWidth={1.75} aria-hidden />
        {unreadMsgs > 0 && <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-primary px-1 text-center text-[11px] font-semibold leading-4 text-white" aria-hidden>{unreadMsgs}</span>}
      </Link>
      <div className="relative">
        <button
          type="button"
          aria-label={`Bildirishnomalar${unread ? `, ${unread} ta yangi` : ""}`}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="relative inline-flex size-9 items-center justify-center rounded-full hover:bg-black/[0.05]"
          data-testid="bell"
        >
          <Bell className="size-5" strokeWidth={1.75} aria-hidden />
          {unread > 0 && <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-danger px-1 text-center text-[11px] font-semibold leading-4 text-white" aria-hidden data-testid="bell-count">{unread}</span>}
        </button>
        {open && (
          <div role="dialog" aria-label="Bildirishnomalar" className="absolute right-0 top-11 z-50 w-[360px] overflow-hidden rounded-card bg-surface shadow-pop">
            <div className="flex items-center justify-between border-b border-separator px-4 py-2.5">
              <p className="text-headline">Bildirishnomalar</p>
              {unread > 0 && (
                <button
                  type="button"
                  className="text-footnote text-primary-text hover:underline"
                  onClick={async () => {
                    setItems((xs) => xs.map((x) => ({ ...x, read_at: x.read_at ?? new Date().toISOString() })));
                    await apiFetch("/api/notifications/read", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
                  }}
                >
                  Hammasini o&apos;qildi
                </button>
              )}
            </div>
            <ul className="max-h-[420px] overflow-y-auto">
              {items.length ? (
                items.map((i) => (
                  <li key={i.id}>
                    <button type="button" onClick={() => openItem(i)} className="flex w-full gap-2 px-4 py-3 text-left hover:bg-black/[0.03]">
                      <span className={`mt-1.5 size-2 shrink-0 rounded-full ${i.read_at ? "bg-transparent" : "bg-primary"}`} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block text-subhead font-medium">{i.title_uz}</span>
                        {i.body_uz && <span className="line-clamp-2 block text-footnote text-muted">{i.body_uz}</span>}
                        <span className="block text-[13px] text-muted">{formatDate(i.created_at)}</span>
                      </span>
                    </button>
                  </li>
                ))
              ) : (
                <li className="px-4 py-8 text-center text-subhead text-muted">Hozircha bildirishnoma yo&apos;q.</li>
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
