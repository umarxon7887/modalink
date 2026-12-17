"use client";
import { ArrowLeft, Check, Download, Hand, Link2, LoaderCircle, Minus, MoreHorizontal, PanelRight, Plus, Redo2, Undo2, Upload } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { EDITOR_MODES, MODE_LABELS, type EditorMode } from "@/lib/studio/doc";
import { useShellPrefs } from "@/lib/studio/shell-store";
import { cn } from "@/lib/utils";
import { EdButton, MenuItem, Popover } from "./shell/ui";

const SW = 1.75;

/**
 * Editor top bar (docs/eskiz-studio §3, stage 1): back · title + version · saved state · mode switcher ·
 * undo/redo · zoom · Ulashish · Eksport · Portfolioga nashr. Under 1180 px (tablets) the secondary actions
 * move into the "…" menu; the mode switcher and publish stay visible.
 */
export function TopBar({
  title,
  onTitle,
  version,
  status,
  saving,
  mode,
  onMode,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  zoom,
  onZoom,
  onShare,
  onExport,
  onPublish,
  canPublish,
  wide,
  panelsOpen,
  onPanels,
}: {
  title: string;
  onTitle: (t: string) => void;
  version: number;
  status: "draft" | "published";
  saving: boolean;
  mode: EditorMode;
  onMode: (m: EditorMode) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  zoom: number;
  onZoom: (z: number) => void;
  onShare: () => void;
  onExport: () => void;
  onPublish: () => void;
  canPublish: boolean;
  wide: boolean;
  panelsOpen: boolean;
  onPanels: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const { toolSide, setToolSide } = useShellPrefs();
  const pct = Math.round(zoom * 100);

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-ed-line bg-ed-bg px-2 text-ed-text sm:px-3" data-testid="editor-topbar">
      <Link href="/studio" aria-label="Studioga qaytish" title="Studioga qaytish" className="grid size-11 shrink-0 place-items-center rounded-[12px] hover:bg-ed-hover focus-visible:outline-2 focus-visible:outline-ed-text">
        <ArrowLeft className="size-5" strokeWidth={SW} aria-hidden />
      </Link>

      <div className="flex min-w-0 flex-1 items-center gap-2 lg:flex-none">
        <input
          aria-label="Ish nomi"
          value={title}
          onChange={(e) => onTitle(e.target.value)}
          maxLength={80}
          className="h-10 w-full min-w-0 rounded-[10px] border border-transparent bg-transparent px-2 text-[15px] font-bold text-ed-text hover:border-ed-line focus:border-ed-muted focus:bg-ed-panel focus:outline-none lg:w-[220px] xl:w-[260px]"
        />
        <span className="hidden shrink-0 rounded-[7px] border border-ed-line px-1.5 py-0.5 text-[11.5px] font-bold text-ed-muted sm:inline" title="Versiyalar soni">
          v{version}
        </span>
        <span className="hidden shrink-0 items-center gap-1 text-[12.5px] text-ed-muted md:inline-flex" role="status" aria-live="polite">
          {saving ? <LoaderCircle className="size-3.5 animate-spin" strokeWidth={2} aria-hidden /> : <Check className="size-3.5 text-sage" strokeWidth={2.4} aria-hidden />}
          {saving ? "Saqlanmoqda…" : status === "published" ? "Nashr qilingan" : "Saqlandi"}
        </span>
      </div>

      {/* mode switcher — always visible (tablet too) */}
      <div role="group" aria-label="Rejim" className="flex shrink-0 rounded-[12px] border border-ed-line bg-ed-panel p-0.5 lg:mx-auto" data-testid="mode-switcher">
        {EDITOR_MODES.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => onMode(m)}
            className={cn(
              "h-10 whitespace-nowrap rounded-[10px] px-3 text-[13.5px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-ed-text sm:px-4",
              mode === m ? (m === "ai" ? "bg-violet text-white" : "border-[1.5px] border-ed-text/60 bg-ed-hover text-ed-text") : "border-[1.5px] border-transparent text-ed-muted hover:text-ed-text",
            )}
          >
            {MODE_LABELS[m]}
          </button>
        ))}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {wide && (
          <>
            <EdButton label="Bekor qilish (Ctrl+Z)" disabled={!canUndo} onClick={onUndo}>
              <Undo2 className="size-5" strokeWidth={SW} aria-hidden />
            </EdButton>
            <EdButton label="Qayta bajarish (Ctrl+Shift+Z)" disabled={!canRedo} onClick={onRedo}>
              <Redo2 className="size-5" strokeWidth={SW} aria-hidden />
            </EdButton>
            <div className="mx-1 flex items-center rounded-[12px] border border-ed-line" role="group" aria-label="Masshtab">
              <EdButton label="Kichiklashtirish" onClick={() => onZoom(zoom / 1.25)} className="size-10">
                <Minus className="size-4" strokeWidth={SW} aria-hidden />
              </EdButton>
              <button type="button" onClick={() => onZoom(1)} className="h-10 w-14 text-[12.5px] font-bold tabular-nums hover:bg-ed-hover" aria-label={`Masshtab ${pct}%, asl holatga qaytarish`}>
                {pct}%
              </button>
              <EdButton label="Kattalashtirish" onClick={() => onZoom(zoom * 1.25)} className="size-10">
                <Plus className="size-4" strokeWidth={SW} aria-hidden />
              </EdButton>
            </div>
            <button type="button" onClick={onShare} className="inline-flex h-11 items-center gap-1.5 rounded-[12px] px-3 text-[13.5px] font-bold hover:bg-ed-hover">
              <Link2 className="size-4" strokeWidth={SW} aria-hidden /> Ulashish
            </button>
            <button type="button" onClick={onExport} className="inline-flex h-11 items-center gap-1.5 rounded-[12px] px-3 text-[13.5px] font-bold hover:bg-ed-hover">
              <Download className="size-4" strokeWidth={SW} aria-hidden /> Eksport
            </button>
          </>
        )}
        {!wide && (
          <EdButton label="Panellar" active={panelsOpen} onClick={onPanels} aria-expanded={panelsOpen}>
            <PanelRight className="size-5" strokeWidth={SW} aria-hidden />
          </EdButton>
        )}
        <div className="relative">
          <EdButton label="Boshqa amallar" onClick={() => setMenu((o) => !o)} aria-expanded={menu} aria-haspopup="menu" data-popover-trigger>
            <MoreHorizontal className="size-5" strokeWidth={SW} aria-hidden />
          </EdButton>
          <Popover open={menu} onClose={() => setMenu(false)} label="Boshqa amallar" className="right-0 top-12 w-[260px]">
            {!wide && (
              <>
                <MenuItem disabled={!canUndo} onClick={onUndo}>
                  <Undo2 className="size-4" strokeWidth={SW} aria-hidden /> Bekor qilish
                </MenuItem>
                <MenuItem disabled={!canRedo} onClick={onRedo}>
                  <Redo2 className="size-4" strokeWidth={SW} aria-hidden /> Qayta bajarish
                </MenuItem>
                <div className="flex items-center gap-1 px-1 py-1" role="group" aria-label="Masshtab">
                  <EdButton label="Kichiklashtirish" onClick={() => onZoom(zoom / 1.25)}>
                    <Minus className="size-4" strokeWidth={SW} aria-hidden />
                  </EdButton>
                  <button type="button" onClick={() => onZoom(1)} className="h-11 flex-1 rounded-[10px] text-[13px] font-bold tabular-nums hover:bg-ed-hover">
                    {pct}%
                  </button>
                  <EdButton label="Kattalashtirish" onClick={() => onZoom(zoom * 1.25)}>
                    <Plus className="size-4" strokeWidth={SW} aria-hidden />
                  </EdButton>
                </div>
                <MenuItem
                  onClick={() => {
                    setMenu(false);
                    onShare();
                  }}
                >
                  <Link2 className="size-4" strokeWidth={SW} aria-hidden /> Ulashish
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    setMenu(false);
                    onExport();
                  }}
                >
                  <Download className="size-4" strokeWidth={SW} aria-hidden /> Eksport (PNG)
                </MenuItem>
                <div className="my-1 h-px bg-ed-line" aria-hidden />
              </>
            )}
            <MenuItem checked={toolSide === "right"} onClick={() => setToolSide(toolSide === "right" ? "left" : "right")}>
              <Hand className="size-4" strokeWidth={SW} aria-hidden /> Asboblar o&apos;ng tomonda
              <span className="ml-auto text-[12px] text-ed-muted">{toolSide === "right" ? "Ha" : "Yo'q"}</span>
            </MenuItem>
          </Popover>
        </div>
        <button
          type="button"
          onClick={onPublish}
          disabled={!canPublish}
          aria-label="Portfolioga nashr"
          title={canPublish ? "Portfolioga nashr" : "Avval AI ko'rinish rejimida render qiling"}
          className="ml-1 inline-flex h-11 items-center gap-1.5 rounded-[12px] bg-studio-cta px-3 text-[13.5px] font-bold text-white hover:bg-studio-cta-hover disabled:cursor-not-allowed disabled:opacity-40 xl:px-4"
        >
          <Upload className="size-4" strokeWidth={SW} aria-hidden />
          <span className="hidden xl:inline">Portfolioga nashr</span>
        </button>
      </div>
    </header>
  );
}
