"use client";
import type { VersionDTO } from "@/lib/data/types";
import { cn, timeAgoUz } from "@/lib/utils";

const KIND: Record<string, string> = { sketch: "Eskiz", render: "Render", variant: "Variant", edit: "Cho'tka", fabric: "Mato" };

export function HistoryTab({ versions, currentId, aiIndex, onPick }: { versions: VersionDTO[]; currentId: string | null; aiIndex: Map<string, number>; onPick: (v: VersionDTO) => void }) {
  if (!versions.length) return <p className="p-2 text-subhead text-muted">Hali versiya yo&apos;q. Eskiz yuklang yoki chizing.</p>;
  return (
    <ul className="grid grid-cols-3 gap-2" aria-label="Versiyalar tarixi">
      {[...versions].reverse().map((v) => {
        const n = aiIndex.get(v.id);
        return (
          <li key={v.id}>
            <button
              type="button"
              onClick={() => onPick(v)}
              aria-current={v.id === currentId ? "true" : undefined}
              aria-label={`${KIND[v.kind]}${n ? ` ${n}` : ""}, ${timeAgoUz(v.created_at)}`}
              className={cn(
                "pressable block w-full overflow-hidden rounded-[10px] border-2 bg-canvas text-left",
                v.id === currentId ? (v.kind === "sketch" ? "border-ink" : "border-ai") : "border-transparent hover:border-separator",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={v.image_url} alt="" className="aspect-square w-full object-contain" loading="lazy" />
              <span className={cn("block truncate px-1.5 py-1 text-[13px]", v.kind === "sketch" ? "text-muted" : "text-ai")}>
                {KIND[v.kind]}
                {n ? ` · ${n}` : ""}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
