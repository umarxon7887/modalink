import Link from "next/link";
import { Avatar } from "@/components/ui/misc";
import type { ConversationListItem } from "@/lib/chat";
import { cn } from "@/lib/utils";

/** Spec §8 ConversationList: chats with unread counts. */
export function ConversationList({ items, activeId }: { items: ConversationListItem[]; activeId?: string }) {
  if (!items.length) return <p className="p-4 text-subhead text-muted">Suhbatlar yo&apos;q.</p>;
  return (
    <ul aria-label="Suhbatlar" className="divide-y divide-separator/60">
      {items.map((c) => (
        <li key={c.id}>
          <Link href={`/xabarlar/${c.id}`} aria-current={c.id === activeId ? "page" : undefined} className={cn("flex items-center gap-3 px-4 py-3 hover:bg-black/[0.03]", c.id === activeId && "bg-black/[0.05]")}>
            <Avatar name={c.avatar_name} src={c.avatar_url} size={40} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-subhead font-semibold">{c.title}</p>
              <p className="truncate text-footnote text-muted">{c.last ?? "—"}</p>
            </div>
            {c.unread > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[13px] font-semibold text-white" aria-label={`${c.unread} ta o'qilmagan`} data-testid="unread">
                {c.unread}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
