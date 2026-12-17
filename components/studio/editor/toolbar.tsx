"use client";
import { Brush, Eraser, LayoutTemplate, MousePointer2, Pencil, Redo2, Ruler, Scissors, Shirt, Spline, Undo2, Upload, Waypoints } from "lucide-react";
import { useRef, useState } from "react";
import { GARMENTS, GARMENT_LABELS, garmentSvg } from "@/lib/demo-art/garment";
import { useEditor } from "@/lib/editor/store";
import type { EditorMode } from "@/lib/studio/doc";
import { cn } from "@/lib/utils";
import { EdButton, Popover } from "./shell/ui";

const ic = "size-5";
const SW = 1.75;

/**
 * Left (or right — tablet setting) tool column. Tools depend on the mode; the hidden sketch file input lives
 * here in every mode so "Yuklash" works from Eskiz and AI ko'rinish alike.
 */
export function Toolbar({
  mode,
  side,
  onUpload,
  hasResult,
  onUndoAi,
  canUndoAi,
  onMato,
  matoOpen,
}: {
  mode: EditorMode;
  side: "left" | "right";
  onUpload: (f: File) => void;
  hasResult: boolean;
  onUndoAi: () => void;
  canUndoAi: boolean;
  onMato: () => void;
  matoOpen: boolean;
}) {
  const { tool, set, undo, redoStroke, strokes, redo } = useEditor();
  const fileRef = useRef<HTMLInputElement>(null);
  const [tplOpen, setTplOpen] = useState(false);

  return (
    <nav
      aria-label="Asboblar"
      data-testid="tool-column"
      className={cn("flex w-[60px] shrink-0 flex-col items-center gap-1 overflow-y-auto border-ed-line bg-ed-bg py-2", side === "left" ? "border-r" : "border-l")}
    >
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg"
        className="sr-only"
        aria-label="Eskiz faylini tanlash"
        data-testid="sketch-input"
        tabIndex={-1}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUpload(f);
          e.target.value = "";
        }}
      />

      {mode !== "lekalo" && (
        <EdButton label="Eskiz yuklash" onClick={() => fileRef.current?.click()}>
          <Upload className={ic} strokeWidth={SW} aria-hidden />
        </EdButton>
      )}

      {mode === "eskiz" && (
        <>
          <EdButton label="Qalam (P)" active={tool === "pen"} onClick={() => set({ tool: "pen" })}>
            <Pencil className={ic} strokeWidth={SW} aria-hidden />
          </EdButton>
          <EdButton label="O'chirg'ich (E)" active={tool === "eraser"} onClick={() => set({ tool: "eraser" })}>
            <Eraser className={ic} strokeWidth={SW} aria-hidden />
          </EdButton>
          <div className="relative">
            <EdButton label="Siluet shablonlari" active={tplOpen} onClick={() => setTplOpen((o) => !o)} aria-expanded={tplOpen} aria-haspopup="menu" data-popover-trigger>
              <LayoutTemplate className={ic} strokeWidth={SW} aria-hidden />
            </EdButton>
            <Popover open={tplOpen} onClose={() => setTplOpen(false)} label="Siluet shablonlari" className={cn("top-0 grid w-[300px] grid-cols-3 gap-1.5 p-2", side === "left" ? "left-12" : "right-12")}>
              {GARMENTS.map((g) => (
                <button
                  key={g}
                  role="menuitem"
                  type="button"
                  className="flex min-h-11 flex-col items-center rounded-[10px] p-1.5 text-[12px] font-semibold hover:bg-ed-hover"
                  onClick={() => {
                    set({ template: g, garment: g, tool: "pen" });
                    setTplOpen(false);
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img alt="" className="size-14 rounded-[8px] bg-ivory" src={`data:image/svg+xml;utf8,${encodeURIComponent(garmentSvg({ garment: g, colors: [] }, "template", 112))}`} />
                  {GARMENT_LABELS[g].uz}
                </button>
              ))}
            </Popover>
          </div>
          <div className="my-1 h-px w-8 bg-ed-line" aria-hidden />
          <EdButton label="Mato paneli" active={matoOpen} onClick={onMato}>
            <Shirt className={ic} strokeWidth={SW} aria-hidden />
          </EdButton>
          <div className="my-1 h-px w-8 bg-ed-line" aria-hidden />
          <EdButton label="Chiziqni bekor qilish" disabled={!strokes.length} onClick={undo}>
            <Undo2 className={ic} strokeWidth={SW} aria-hidden />
          </EdButton>
          <EdButton label="Chiziqni qaytarish" disabled={!redo.length} onClick={redoStroke}>
            <Redo2 className={ic} strokeWidth={SW} aria-hidden />
          </EdButton>
        </>
      )}

      {mode === "ai" && (
        <>
          <EdButton
            label="Cho'tka — maska (B)"
            tone="ai"
            active={tool === "brush"}
            disabled={!hasResult}
            onClick={() => set({ tool: tool === "brush" ? null : "brush", compare: false })}
          >
            <Brush className={ic} strokeWidth={SW} aria-hidden />
          </EdButton>
          <div className="my-1 h-px w-8 bg-ed-line" aria-hidden />
          <button
            type="button"
            onClick={onUndoAi}
            disabled={!canUndoAi}
            className="min-h-11 w-12 rounded-[12px] py-1.5 text-[12px] font-bold leading-4 text-violet-2 hover:bg-violet-soft disabled:opacity-35"
            aria-label="Qaytarish: oxirgi AI o'zgarishini bekor qilish"
            title="Oxirgi AI o'zgarishini bekor qilish"
          >
            Qayta&shy;rish
          </button>
        </>
      )}

      {mode === "lekalo" && (
        // stage 4 tools, shown so the mode reads right; disabled until then
        <>
          {[
            { l: "Tanlash", I: MousePointer2 },
            { l: "To'g'ri chiziq", I: Waypoints },
            { l: "Egri chiziq", I: Spline },
            { l: "Chok haqi", I: Scissors },
            { l: "O'lchash", I: Ruler },
          ].map(({ l, I }) => (
            <EdButton key={l} label={`${l} — tez orada`} disabled>
              <I className={ic} strokeWidth={SW} aria-hidden />
            </EdButton>
          ))}
        </>
      )}
    </nav>
  );
}
