"use client";
import { ArrowLeft, Link2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";

export function TopBar({
  title,
  onTitle,
  status,
  onShare,
  onPublish,
  canPublish,
}: {
  title: string;
  onTitle: (t: string) => void;
  status: "draft" | "published";
  onShare: () => void;
  onPublish: () => void;
  canPublish: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <Link href="/studio" aria-label="Studioga qaytish" className="pressable inline-flex size-10 items-center justify-center rounded-button hover:bg-black/[0.05]">
        <ArrowLeft className="size-5" strokeWidth={1.75} />
      </Link>
      <input
        aria-label="Ish nomi"
        value={title}
        onChange={(e) => onTitle(e.target.value)}
        maxLength={80}
        className="h-10 w-[360px] min-w-0 rounded-input bg-transparent px-2 text-title2 hover:bg-black/[0.04] focus:bg-surface focus:outline-none"
      />
      <Badge tone={status === "published" ? "published" : "draft"}>{status === "published" ? "Nashr qilingan" : "Qoralama"}</Badge>
      <div className="ml-auto flex items-center gap-2">
        <Button onClick={onShare}>
          <Link2 className="size-4" strokeWidth={1.75} aria-hidden /> Ulashish
        </Button>
        <Button variant="primary" onClick={onPublish} disabled={!canPublish}>
          Portfolioga nashr
        </Button>
      </div>
    </div>
  );
}
