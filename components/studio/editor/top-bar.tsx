"use client";
import { Check, Link2, Upload } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/ui/ml";

/** Prototype 06 header: "Studio — muharrir", editable work title, saved state, share + publish. */
export function TopBar({
  title,
  onTitle,
  status,
  onShare,
  onPublish,
  canPublish,
  saving,
}: {
  title: string;
  onTitle: (t: string) => void;
  status: "draft" | "published";
  onShare: () => void;
  onPublish: () => void;
  canPublish: boolean;
  saving?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-end gap-4">
      <div className="min-w-0 flex-1">
        <Link href="/studio" aria-label="Studioga qaytish" className="text-[12.5px] text-grey-1 hover:text-ink">
          ← Studio
        </Link>
        <h1 className="mt-0.5 text-[34px] leading-tight md:text-[38px]">
          Studio — <em>muharrir</em>
        </h1>
        <div className="mt-1 flex items-center gap-2 text-[14px] text-grey-1">
          <input
            aria-label="Ish nomi"
            value={title}
            onChange={(e) => onTitle(e.target.value)}
            maxLength={80}
            className="h-8 w-[min(360px,60vw)] min-w-0 rounded-[9px] border border-transparent bg-transparent px-1.5 text-[15px] font-semibold text-ink transition-colors hover:border-line hover:bg-white focus:border-violet-line focus:bg-white focus:outline-none"
          />
          <span className="hidden sm:inline">· eskizdan tayyor ko&apos;rinishgacha</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone={status === "published" ? "sage" : "neutral"}>
          <Check className="size-3.5" strokeWidth={2} aria-hidden />
          {saving ? "Saqlanmoqda…" : status === "published" ? "Nashr qilingan" : "Qoralama · saqlandi"}
        </Pill>
        <Button onClick={onShare}>
          <Link2 className="size-4" strokeWidth={1.75} aria-hidden /> Ulashish
        </Button>
        <Button variant="primary" onClick={onPublish} disabled={!canPublish}>
          <Upload className="size-4" strokeWidth={1.75} aria-hidden /> Portfolioga nashr
        </Button>
      </div>
    </div>
  );
}
