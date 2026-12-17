"use client";
import { useEditor } from "@/lib/editor/store";
import { cn } from "@/lib/utils";

/**
 * Two vertical sliders on the canvas edge (brush size, opacity) — the tablet pattern: the off hand changes
 * them without opening a panel. Native range inputs keep keyboard and screen-reader support.
 */
export function EdgeSliders({ side }: { side: "left" | "right" }) {
  const { penSize, penOpacity, set } = useEditor();
  return (
    <div
      className={cn("absolute top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-3 rounded-[16px] border border-ed-line bg-ed-panel/95 px-1 py-3 text-ed-text shadow-[0_8px_24px_rgba(43,38,34,.08)]", side === "left" ? "left-3" : "right-3")}
      data-testid="edge-sliders"
    >
      <span className="grid size-6 place-items-center" aria-hidden>
        <span className="rounded-full bg-ed-text/80" style={{ width: Math.max(3, Math.min(22, penSize)), height: Math.max(3, Math.min(22, penSize)) }} />
      </span>
      <input type="range" className="ed-vslider h-36" aria-label="Qalam o'lchami" min={1} max={40} value={penSize} onChange={(e) => set({ penSize: Number(e.target.value) })} />
      <span className="text-[11px] font-bold tabular-nums">{penSize}</span>
      <div className="h-px w-6 bg-ed-line" aria-hidden />
      <input type="range" className="ed-vslider h-36" aria-label="Shaffoflik" min={10} max={100} step={5} value={Math.round(penOpacity * 100)} onChange={(e) => set({ penOpacity: Number(e.target.value) / 100 })} />
      <span className="text-[11px] font-bold tabular-nums">{Math.round(penOpacity * 100)}%</span>
    </div>
  );
}
