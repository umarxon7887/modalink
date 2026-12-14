"use client";
import { Brush, Eye, Layers, Palette, Plus, Shirt, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Media, Spark } from "@/components/ui/ml";
import { cn } from "@/lib/utils";
import { type ToolKey, useCreateWork } from "./new-work-button";

export function NewWorkButton({
  label = "Yangi ish",
  size = "lg",
  forOffer = null,
  variant = "primary",
  className,
}: {
  label?: string;
  size?: "md" | "lg";
  forOffer?: string | null;
  variant?: "primary" | "dark" | "secondary";
  className?: string;
}) {
  const { create, busy } = useCreateWork();
  return (
    <Button variant={variant} size={size} loading={busy} onClick={() => create(undefined, forOffer)} className={className}>
      {!busy && <Plus className="size-5" strokeWidth={1.75} aria-hidden />}
      {label}
    </Button>
  );
}

/** "AI bilan g'oya topish": opens a new draft with the render tool active. */
export function AiIdeaButton() {
  const { create, busy } = useCreateWork();
  return (
    <Button variant="primary" size="lg" loading={busy} onClick={() => create("render")}>
      {!busy && <Spark className="size-4" />}
      AI bilan g&apos;oya topish
    </Button>
  );
}

/** AI vositalari (prototype 05): four soft-violet cards + secondary tools. aria-labels keep the tool names. */
export function ToolCards({ stylePct = 92 }: { stylePct?: number }) {
  const { create, busy } = useCreateWork();
  const card = "aibox lift group flex min-h-[136px] items-center gap-3 p-4 text-left disabled:cursor-wait";
  return (
    <div className="space-y-3">
      <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button type="button" disabled={busy} onClick={() => create("render")} aria-label="Eskizdan render" className={card}>
          <span className="min-w-0 flex-1">
            <Wand2 className="size-5 text-violet" strokeWidth={1.6} aria-hidden />
            <b className="mt-3 block text-[16px]">AI render</b>
            <span className="text-[12.5px] text-grey-1">Eskizni realistik ko&apos;rinishga aylantiring</span>
          </span>
          <Media src="/media/studio/render.webp" alt="" className="h-24 w-[72px] shrink-0 rounded-[10px]" sizes="72px" />
        </button>
        <button type="button" disabled={busy} onClick={() => create("advisor")} aria-label="AI maslahatchi" className={card}>
          <span className="min-w-0 flex-1">
            <Eye className="size-5 text-violet" strokeWidth={1.6} aria-hidden />
            <b className="mt-3 block text-[16px]">Uslub tahlili</b>
            <span className="text-[12.5px] text-grey-1">Dizayn uslubingizni AI aniqlaydi</span>
          </span>
          <span
            className="grid size-[76px] shrink-0 place-items-center rounded-full"
            style={{ background: `conic-gradient(var(--color-violet) ${stylePct}%, #fff 0)` }}
            aria-label={`Uslub mosligi ${stylePct}%`}
            role="img"
          >
            <span className="grid size-[60px] place-items-center rounded-full bg-violet-soft text-[15px] font-extrabold">{stylePct}%</span>
          </span>
        </button>
        <button type="button" disabled={busy} onClick={() => create("variants")} aria-label="Rang variantlari" className={card}>
          <span className="min-w-0 flex-1">
            <Layers className="size-5 text-violet" strokeWidth={1.6} aria-hidden />
            <b className="mt-3 block text-[16px]">Variatsiya</b>
            <span className="text-[12.5px] text-grey-1">Bitta dizayndan bir necha variant</span>
          </span>
          <Media src="/media/studio/variant2.webp" alt="" className="h-24 w-[72px] shrink-0 rounded-[10px]" sizes="72px" />
        </button>
        <button type="button" disabled={busy} onClick={() => create("fabric")} aria-label="Print va mato almashtirish" className={card}>
          <span className="min-w-0 flex-1">
            <Palette className="size-5 text-violet" strokeWidth={1.6} aria-hidden />
            <b className="mt-3 block text-[16px]">Kolleksiya rejasi</b>
            <span className="text-[12.5px] text-grey-1">Mato, print va palitra bir joyda</span>
          </span>
          <span className="flex shrink-0 flex-col gap-1.5" aria-hidden>
            {["#B76E50", "#527763", "#7654C4", "#E8DDC8"].map((c) => (
              <span key={c} className="size-5 rounded-md" style={{ background: c }} />
            ))}
          </span>
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => create("brush")} aria-label="Cho'tka bilan tahrir" className="btn-lift inline-flex h-[34px] items-center gap-2 rounded-[10px] border border-line bg-white px-3 text-[13px] font-bold">
          <Brush className="size-4" strokeWidth={1.7} aria-hidden /> Cho&apos;tka bilan tahrir
        </button>
        <button type="button" disabled={busy} onClick={() => create("fabric")} className="btn-lift inline-flex h-[34px] items-center gap-2 rounded-[10px] border border-line bg-white px-3 text-[13px] font-bold">
          <Shirt className="size-4" strokeWidth={1.7} aria-hidden /> Mato almashtirish
        </button>
        <span className={cn("inline-flex h-[34px] items-center gap-2 rounded-[10px] border border-dashed border-line px-3 text-[13px] font-semibold text-grey-1")}>Moodboard — tez orada</span>
      </div>
    </div>
  );
}
