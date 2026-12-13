"use client";
import { Eraser } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip, Slider } from "@/components/ui/misc";
import { Spark } from "@/components/ui/ml";
import { useEditor } from "@/lib/editor/store";
import { GARMENT_OPTIONS, STYLE_CHIPS } from "@/lib/tags-dict";

export function PromptBar({ onRender, onEdit, hasResult }: { onRender: () => void; onEdit: () => void; hasResult: boolean }) {
  const s = useEditor();
  const brush = s.tool === "brush" && hasResult;

  if (brush)
    return (
      <form
        className="aibox flex flex-wrap items-center gap-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          onEdit();
        }}
      >
        <input
          aria-label="Belgilangan joyni nima qilamiz?"
          placeholder="Belgilangan joyni nima qilamiz? Masalan: uzun yeng"
          value={s.instruction}
          onChange={(e) => s.set({ instruction: e.target.value })}
          className="h-12 min-w-[240px] flex-1 rounded-input border border-violet-line bg-white px-3.5 text-[14px] focus:shadow-[0_0_0_4px_var(--color-violet-soft)] focus:outline-none"
          autoFocus
        />
        <div className="flex items-center gap-2 text-footnote text-muted">
          Cho&apos;tka
          <Slider label="Cho'tka o'lchami" value={s.brushSize} min={8} max={140} onChange={(v) => s.set({ brushSize: v })} className="w-28" />
        </div>
        <Button type="button" variant="plain" onClick={() => s.set({ mask: [] })} disabled={!s.mask.length}>
          <Eraser className="size-4" strokeWidth={1.75} aria-hidden /> Tozalash
        </Button>
        <Button type="submit" variant="ai" size="lg" disabled={!s.mask.length || !s.instruction.trim() || !!s.busy} loading={s.busy?.task === "edit"}>
          Qo&apos;llash · 1 kredit
        </Button>
      </form>
    );

  return (
    <form
      className="aibox flex flex-col gap-3 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        onRender();
      }}
    >
      <p className="flex items-center gap-2 text-[13px] font-bold text-violet-2">
        <Spark className="size-[15px] text-violet" /> AI uchun tavsif <span className="font-semibold text-violet/70">(prompt)</span>
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <input
          aria-label="Qisqa tavsif"
          placeholder="Masalan: zig'ir matodan yozgi ko'ylak, pastel ranglar"
          value={s.description}
          onChange={(e) => s.set({ description: e.target.value })}
          className="h-12 min-w-[260px] flex-1 rounded-input border border-line bg-white px-3.5 text-[14px] focus:border-violet-line focus:shadow-[0_0_0_4px_var(--color-violet-soft)] focus:outline-none"
          maxLength={400}
        />
        <select
          aria-label="Kiyim turi"
          value={s.garment}
          onChange={(e) => s.set({ garment: e.target.value as typeof s.garment })}
          className="h-12 rounded-input border border-line bg-white px-3 text-[14px]"
        >
          {GARMENT_OPTIONS.map((g) => (
            <option key={g.value} value={g.value}>
              {g.uz}
            </option>
          ))}
        </select>
        <Button type="submit" variant="ai" size="lg" disabled={!!s.busy} loading={s.busy?.task === "render"}>
          <Spark className="size-4" spin={false} /> Render · 1 kredit
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Uslub">
        <span className="mr-1 text-footnote text-muted">Uslub:</span>
        {STYLE_CHIPS.map((c) => (
          <Chip key={c.uz} selected={s.style === c.uz} onClick={() => s.set({ style: c.uz })}>
            {c.uz}
          </Chip>
        ))}
      </div>
    </form>
  );
}
