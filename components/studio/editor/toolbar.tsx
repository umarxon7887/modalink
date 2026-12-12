"use client";
import { Brush, Eraser, LayoutTemplate, Pencil, Redo2, Undo2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { IconButton } from "@/components/ui/button";
import { GARMENTS, GARMENT_LABELS, garmentSvg } from "@/lib/demo-art/garment";
import { useEditor } from "@/lib/editor/store";
import { cn } from "@/lib/utils";

const ic = "size-5";

export function Toolbar({ onUpload, hasResult, onUndoAi, canUndoAi }: { onUpload: (f: File) => void; hasResult: boolean; onUndoAi: () => void; canUndoAi: boolean }) {
  const { tool, set, undo, redoStroke, strokes, redo } = useEditor();
  const fileRef = useRef<HTMLInputElement>(null);
  const [tplOpen, setTplOpen] = useState(false);

  return (
    <nav aria-label="Asboblar" className="material relative flex w-14 shrink-0 flex-col items-center gap-1 rounded-card p-2 shadow-card">
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg"
        className="sr-only"
        aria-label="Eskiz faylini tanlash"
        data-testid="sketch-input"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUpload(f);
          e.target.value = "";
        }}
      />
      <IconButton label="Yuklash" onClick={() => fileRef.current?.click()}>
        <Upload className={ic} strokeWidth={1.75} />
      </IconButton>
      <IconButton label="Qalam (P)" active={tool === "pen"} onClick={() => set({ tool: "pen" })}>
        <Pencil className={ic} strokeWidth={1.75} />
      </IconButton>
      <IconButton label="O'chirg'ich (E)" active={tool === "eraser"} onClick={() => set({ tool: "eraser" })}>
        <Eraser className={ic} strokeWidth={1.75} />
      </IconButton>
      <IconButton
        label="Cho'tka — maska (B)"
        tone="ai"
        active={tool === "brush"}
        disabled={!hasResult}
        onClick={() => set({ tool: tool === "brush" ? "pen" : "brush", compare: false })}
      >
        <Brush className={ic} strokeWidth={1.75} />
      </IconButton>
      <div className="relative">
        <IconButton label="Shablonlar" active={tplOpen} onClick={() => setTplOpen((o) => !o)} aria-expanded={tplOpen}>
          <LayoutTemplate className={ic} strokeWidth={1.75} />
        </IconButton>
        {tplOpen && (
          <div role="menu" aria-label="Siluet shablonlari" className="absolute left-12 top-0 z-30 grid w-[296px] grid-cols-3 gap-2 rounded-card bg-surface p-3 shadow-pop">
            {GARMENTS.map((g) => (
              <button
                key={g}
                role="menuitem"
                type="button"
                className="pressable flex flex-col items-center rounded-[12px] border border-separator p-1.5 hover:bg-bg"
                onClick={() => {
                  set({ template: g, garment: g, tool: "pen" });
                  setTplOpen(false);
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt="" className="size-16" src={`data:image/svg+xml;utf8,${encodeURIComponent(garmentSvg({ garment: g, colors: [] }, "template", 128))}`} />
                <span className="text-footnote">{GARMENT_LABELS[g].uz}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="my-1 h-px w-8 bg-separator" aria-hidden />
      <IconButton label="Bekor qilish (Ctrl+Z)" disabled={!strokes.length} onClick={undo}>
        <Undo2 className={ic} strokeWidth={1.75} />
      </IconButton>
      <IconButton label="Qayta bajarish (Ctrl+Shift+Z)" disabled={!redo.length} onClick={redoStroke}>
        <Redo2 className={ic} strokeWidth={1.75} />
      </IconButton>
      <button
        type="button"
        onClick={onUndoAi}
        disabled={!canUndoAi}
        className={cn("pressable mt-1 w-12 rounded-[10px] py-1.5 text-[13px] font-medium leading-4 text-ai hover:bg-ai-soft disabled:text-muted disabled:opacity-50")}
        aria-label="Qaytarish: oxirgi AI o'zgarishini bekor qilish"
        title="Oxirgi AI o'zgarishini bekor qilish"
      >
        Qayta&shy;rish
      </button>
    </nav>
  );
}
