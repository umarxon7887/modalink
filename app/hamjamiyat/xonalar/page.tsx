import { Hash } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/misc";
import { roomsOverview } from "@/lib/community";
import { getCurrentProfile } from "@/lib/data/session";

export const metadata: Metadata = { title: "G'oya xonalari" };

export default async function RoomsPage() {
  const viewer = await getCurrentProfile().catch(() => null);
  const rooms = await roomsOverview(viewer);
  return (
    <section aria-labelledby="rooms-h">
      <h1 id="rooms-h" className="text-title">G&apos;oya xonalari</h1>
      <p className="mt-1 text-subhead text-muted">Mavzuli guruh suhbatlari: fikr almashing, birgalikda loyiha boshlang.</p>
      <ul className="mt-5 grid items-stretch gap-3 md:grid-cols-2" data-testid="rooms">
        {rooms.map((r) => (
          <li key={r.id}>
            <Link href={`/hamjamiyat/xonalar/${r.slug}`}>
              <Card className="flex h-full items-center gap-3 p-4 hover:shadow-pop">
                <Hash className="size-5 text-muted" strokeWidth={1.75} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-headline">{r.slug}</p>
                  <p className="truncate text-footnote text-muted">{r.title}</p>
                </div>
                <span className="text-footnote text-muted">{r.members} a&apos;zo</span>
                {r.unread > 0 && <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[13px] font-semibold text-white">{r.unread}</span>}
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
