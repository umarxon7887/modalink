"use client";
import { ArrowUpRight, Eye, Heart, PenLine } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/misc";
import { Face, Media, Pill, Spark } from "@/components/ui/ml";
import type { WorkCardDTO } from "@/lib/data/types";
import { cn, timeAgoUz } from "@/lib/utils";
import { compact, daysAgoUz, workKind, workTags, workYear } from "@/lib/work-meta";

type Scored = WorkCardDTO & { score?: number | null; why_uz?: string | null };

/**
 * Design v2 work card (prototype 02-katalog): 4:5 image with slow zoom, "✳ Nega mos" pill, heart (save),
 * kind pill, designer row, italic Playfair title, tags, views / likes / time-ago.
 * The title is the first <p> inside the link (e2e reads "a p:first-child").
 */
export function WorkTile({
  work,
  saved,
  onSave,
  showDesigner = true,
  className,
  imgH = "aspect-[4/5]",
  sizes = "(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 22vw",
}: {
  work: Scored;
  saved?: boolean;
  onSave?: () => void;
  showDesigner?: boolean;
  className?: string;
  imgH?: string;
  sizes?: string;
}) {
  const kind = workKind(work);
  const tags = workTags(work);
  return (
    <article className={cn("ml-card lift group relative overflow-hidden", className)}>
      <Link href={`/w/${work.slug}`} className="block focus-visible:outline-offset-[-3px]">
        <div className={cn("zoom-img relative", imgH)}>
          <Media src={work.cover_url} alt={work.title} className="absolute inset-0" sizes={sizes} position="center 25%" />
          <Pill tone="white" className="absolute bottom-2.5 left-2.5">
            {kind}
          </Pill>
          {work.why_uz && (
            <span className="absolute inset-x-2.5 bottom-2.5 translate-y-1 rounded-[12px] bg-white/95 px-3 py-2 text-[12.5px] text-ink opacity-0 shadow-card backdrop-blur transition-[opacity,transform] duration-300 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100" data-testid="why">
              <span className="font-bold text-violet-2">✳ Nega mos: </span>
              {work.why_uz}
            </span>
          )}
        </div>
        <div className="px-4 pb-3.5 pt-3.5">
          <p className="serif truncate text-[19px] italic leading-tight before:content-['“'] after:content-['”']">{work.title}</p>
          {showDesigner && work.owner && (
            <div className="mt-2.5 flex items-center gap-2">
              <Face name={work.owner.full_name} src={work.owner.avatar_url} size={26} />
              <div className="min-w-0 leading-tight">
                <span className="block truncate text-[13px] font-bold">
                  {work.owner.full_name}
                  {work.owner.verified && (
                    <span className="ml-1 text-violet" aria-label="Tasdiqlangan">
                      ✓
                    </span>
                  )}
                </span>
                <span className="block text-[12px] text-grey-1">
                  {work.owner.city} · {workYear(work)}
                </span>
              </div>
            </div>
          )}
          {tags.length > 0 && (
            <div className="mt-2.5 flex gap-1.5 overflow-hidden">
              {tags.map((t) => (
                <Pill key={t} size="sm">
                  {t}
                </Pill>
              ))}
            </div>
          )}
          <div className="mt-3 flex items-center gap-3.5 text-[12px] text-grey-1">
            <span className="inline-flex items-center gap-1">
              <Eye className="size-3.5" strokeWidth={1.7} aria-hidden /> {compact(work.views ?? 0)}
              <span className="sr-only">ko&apos;rish</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Heart className="size-3.5" strokeWidth={1.7} aria-hidden /> {compact(work.likes_count)}
              <span className="sr-only">yoqtirish</span>
            </span>
            <span className="ml-auto">{daysAgoUz(work.published_at)}</span>
          </div>
        </div>
      </Link>
      {work.score != null && (
        <span className="pointer-events-none absolute right-2.5 top-2.5" aria-label={`AI: ${work.score}% mos`}>
          <Pill tone="violet" className="bg-violet-soft/95 backdrop-blur">
            <Spark className="size-3" /> Nega mos: {work.score}%
          </Pill>
        </span>
      )}
      {onSave && (
        <button
          type="button"
          onClick={onSave}
          aria-pressed={!!saved}
          aria-label={saved ? "Saqlanganlardan olib tashlash" : "Saqlash"}
          className={cn(
            "absolute left-2.5 top-2.5 grid size-8 place-items-center rounded-full bg-white/95 shadow-card backdrop-blur transition-transform hover:scale-110 active:scale-95",
            saved ? "text-terracotta" : "text-ink",
          )}
        >
          <Heart className={cn("size-4", saved && "fill-terracotta")} strokeWidth={1.8} aria-hidden />
        </button>
      )}
    </article>
  );
}

/** Large preview for the latest project, compact rows for the work library. */
export function WorkCard({ work, href, compact }: { work: WorkCardDTO; href: string; compact?: boolean }) {
  const published = work.status === "published";
  return (
    <Link href={href} className={cn("group flex min-w-0 rounded-xl focus-visible:outline-violet", compact ? "items-center gap-3 py-3 hover:bg-ivory" : "flex-col gap-4")}>
      <div className={cn("zoom-img relative overflow-hidden", compact ? "size-14 shrink-0 rounded-[10px]" : "h-44 rounded-xl")}>
        {work.cover_url ? (
          <Media src={work.cover_url} alt="" className="absolute inset-0" sizes={compact ? "56px" : "(max-width: 1023px) 90vw, 30vw"} position="center 25%" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 bg-[#f6f2fc] bg-[radial-gradient(#ddd2f1_1px,transparent_1px)] bg-size-[14px_14px] text-violet-2">
            <span className={cn("grid place-items-center rounded-full bg-white shadow-sm", compact ? "size-8" : "size-12")}>
              <PenLine className={compact ? "size-4" : "size-6"} strokeWidth={1.6} aria-hidden />
            </span>
            {!compact && <span className="text-[13px] font-semibold">Eskiz yo&apos;q</span>}
          </div>
        )}
        {!compact && (
          <Badge tone={published ? "published" : "draft"} className="absolute left-3 top-3">
            {published ? "Nashr qilingan" : "Qoralama"}
          </Badge>
        )}
      </div>
      <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className={cn("truncate group-hover:text-violet-2", compact ? "text-sm" : "text-base")}>{work.title}</h3>
          <p className="mt-1 text-xs text-grey-1">
            {compact && <span className={published ? "text-sage-2" : "text-terracotta-2"}>{published ? "Nashr qilingan" : "Qoralama"} · </span>}
            {timeAgoUz(work.updated_at)}
          </p>
        </div>
        <ArrowUpRight className="size-[18px] shrink-0 text-grey-1 group-hover:text-violet" aria-hidden />
      </div>
    </Link>
  );
}

/** Skeleton for a WorkTile while results load. */
export function WorkTileSkeleton() {
  return (
    <div className="ml-card overflow-hidden" aria-hidden>
      <div className="skeleton aspect-[4/5] rounded-none" />
      <div className="space-y-2.5 p-4">
        <div className="skeleton h-5 w-3/4 rounded-md" />
        <div className="flex items-center gap-2">
          <div className="skeleton size-[26px] rounded-full" />
          <div className="skeleton h-3.5 w-1/2 rounded-md" />
        </div>
        <div className="skeleton h-3 w-2/3 rounded-md" />
      </div>
    </div>
  );
}
