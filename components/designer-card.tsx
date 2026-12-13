"use client";
import Link from "next/link";
import { Face, Media, MatchPill, ReadyPill } from "@/components/ui/ml";
import type { WorkCardDTO } from "@/lib/data/types";
import { compact } from "@/lib/work-meta";

export interface DesignerCardData {
  id: string;
  handle: string;
  full_name: string;
  avatar_url: string | null;
  city: string | null;
  open_to: string[];
  specialties?: string[];
  follower_count?: number;
  verified?: boolean;
}

export const isReady = (open_to: string[]) => open_to.some((o) => o === "freelance" || o === "fulltime");

/** Design v2 designer card (prototype 02-katalog "Dizaynerlar"): avatar, ✓, ready, ✳ match, 3 works strip. */
export function DesignerCard({ d, works, score, why, testId = "designer-card" }: { d: DesignerCardData; works: WorkCardDTO[]; score?: number | null; why?: string | null; testId?: string }) {
  return (
    <article className="ml-card lift flex h-full flex-col p-4" data-testid={testId}>
      <div className="flex items-center gap-3">
        <Face name={d.full_name} src={d.avatar_url} size={52} />
        <div className="min-w-0 flex-1">
          <Link href={`/d/${d.handle}`} className="block truncate text-[15px] font-bold hover:underline">
            {d.full_name}
            {d.verified && <span className="ml-1 text-violet">✓</span>}
          </Link>
          <p className="truncate text-[12px] text-grey-1">{[d.specialties?.[0], d.city].filter(Boolean).join(" · ")}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {isReady(d.open_to) && <ReadyPill />}
            {score != null && score > 0 && <MatchPill value={score} size="sm" />}
          </div>
        </div>
      </div>
      <div className="mt-3.5 grid grid-cols-3 gap-1.5">
        {works.slice(0, 3).map((w) => (
          <Link key={w.id} href={`/w/${w.slug}`} aria-label={w.title} className="zoom-img block overflow-hidden rounded-[10px]">
            <Media src={w.cover_url} alt="" className="h-[110px]" sizes="140px" />
          </Link>
        ))}
      </div>
      {why && (
        <div className="aibox mt-3 px-3 py-2">
          <p className="text-[12.5px] font-bold text-violet-2">Nega mos</p>
          <p className="text-[12.5px] text-ink">{why}</p>
        </div>
      )}
      <div className="mt-auto flex justify-between pt-3 text-[12px] text-grey-1">
        <span>
          {works.length} ish{d.follower_count ? ` · ${compact(d.follower_count)} kuzatuvchi` : ""}
        </span>
        <Link href={`/d/${d.handle}`} className="font-bold text-violet-2 hover:underline">
          Profil →
        </Link>
      </div>
    </article>
  );
}
