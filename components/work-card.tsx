import Link from "next/link";
import { Badge } from "@/components/ui/misc";
import type { WorkCardDTO } from "@/lib/data/types";
import { timeAgoUz } from "@/lib/utils";

/** Clean card (spec §2 Dribbble pattern): cover, title, status, last edit. */
export function WorkCard({ work, href }: { work: WorkCardDTO; href: string }) {
  return (
    <Link href={href} className="pressable group block rounded-card bg-surface p-2 shadow-card hover:shadow-pop">
      <div className="aspect-square overflow-hidden rounded-[12px] bg-canvas">
        {work.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={work.cover_url} alt={work.title} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
        ) : (
          <div className="flex h-full items-center justify-center text-footnote text-muted">Eskiz yo&apos;q</div>
        )}
      </div>
      <div className="px-1.5 pb-1 pt-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate text-headline">{work.title}</h3>
          <Badge tone={work.status === "published" ? "published" : "draft"}>{work.status === "published" ? "Nashr qilingan" : "Qoralama"}</Badge>
        </div>
        <p className="mt-0.5 text-footnote text-muted">{timeAgoUz(work.updated_at)}</p>
      </div>
    </Link>
  );
}
