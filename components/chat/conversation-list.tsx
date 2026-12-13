import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { EmptyState, Face } from "@/components/ui/ml";
import type { ConversationListItem } from "@/lib/chat";
import { cn } from "@/lib/utils";

/** Design v2 ConversationList: chats with unread counts. */
export function ConversationList({ items, activeId }: { items: ConversationListItem[]; activeId?: string }) {
  if (!items.length) {
    return (
      <EmptyState
        title="Suhbatlar yo'q"
        text="Dizayner yoki biznes sahifasidan suhbat boshlashingiz mumkin."
        icon={<MessageCircle className="size-5" strokeWidth={1.7} />}
        className="border-0 py-10"
      />
    );
  }
  return (
    <ul aria-label="Suhbatlar" className="divide-y divide-line">
      {items.map((c) => {
        const active = c.id === activeId;
        return (
          <li key={c.id}>
            <Link
              href={`/xabarlar/${c.id}`}
              aria-current={active ? "page" : undefined}
              className={cn("flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-ivory", active && "bg-violet-soft/60")}
            >
              <Face name={c.avatar_name} src={c.avatar_url} size={42} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-bold text-ink">{c.title}</p>
                <p className="truncate text-[12.5px] text-grey-1">{c.last ?? "—"}</p>
              </div>
              {c.unread > 0 && (
                <span
                  className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-violet px-1.5 text-[12px] font-bold text-white"
                  aria-label={`${c.unread} ta o'qilmagan`}
                  data-testid="unread"
                >
                  {c.unread}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
