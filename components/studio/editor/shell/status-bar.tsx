"use client";
import { GARMENT_LABELS, type GarmentType } from "@/lib/demo-art/garment";
import { MODE_LABELS, paperLabel, type EditorMode, type StudioDoc } from "@/lib/studio/doc";

const TOOL_LABELS: Record<string, string> = { pen: "Qalam", eraser: "O'chirg'ich", brush: "Cho'tka (maska)" };

/** Bottom status line: mode · paper · garment · tool · zoom · Zen hint. */
export function StatusBar({ mode, doc, garment, tool, zoom }: { mode: EditorMode; doc: StudioDoc | null; garment: GarmentType; tool: string | null; zoom: number }) {
  return (
    <footer className="flex h-8 shrink-0 items-center gap-4 overflow-hidden border-t border-ed-line bg-ed-bg px-3 text-[12px] text-ed-muted" data-testid="status-bar">
      <span className="font-bold text-ed-text">{MODE_LABELS[mode]}</span>
      {doc && <span className="hidden sm:inline">{paperLabel(doc.paper)}</span>}
      <span>{GARMENT_LABELS[garment]?.uz}</span>
      {tool && TOOL_LABELS[tool] && <span className="hidden md:inline">Asbob: {TOOL_LABELS[tool]}</span>}
      <span className="tabular-nums">{Math.round(zoom * 100)}%</span>
      <span className="ml-auto hidden lg:inline">Tab yoki F — Zen rejimi</span>
    </footer>
  );
}
