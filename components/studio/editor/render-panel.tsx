"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { ReactCompareSlider, ReactCompareSliderImage } from "react-compare-slider";
import { AiLabel } from "@/components/ui/misc";
import type { VersionDTO } from "@/lib/data/types";
import { useEditor } from "@/lib/editor/store";
import { TOKENS } from "@/lib/tokens";

const MaskCanvas = dynamic(() => import("./mask-canvas"), { ssr: false });

const STAGES: Record<string, string[]> = {
  render: ["Eskiz tahlil qilinmoqda…", "Siluet quriladi…", "Mato qo'llanmoqda…", "Yorug'lik sozlanmoqda…"],
  variants: ["Palitralar tayyorlanmoqda…", "4 ta variant bo'yalmoqda…", "Natijalar saqlanmoqda…"],
  edit: ["Belgilangan joy aniqlanmoqda…", "O'zgarish qo'llanmoqda…", "Chegaralar tekislanmoqda…"],
  fabric: ["Mato tanlanmoqda…", "Naqsh joylashtirilmoqda…", "Burmalar saqlanmoqda…"],
};

function Staged({ task }: { task: string }) {
  const steps = STAGES[task] ?? STAGES.render;
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => Math.min(x + 1, steps.length - 1)), 2200);
    return () => clearInterval(t);
  }, [steps.length]);
  return (
    <div className="ai-shimmer absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[14px]" role="status" aria-live="polite">
      <Sparkles className="size-7 animate-pulse text-ai" strokeWidth={1.75} aria-hidden />
      <AnimatePresence mode="wait">
        <motion.p key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="text-subhead font-medium text-ai">
          {steps[i]}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

export function RenderPanel({ result, sketch, label, size }: { result: VersionDTO | null; sketch: VersionDTO | null; label: number | null; size: number }) {
  const { busy, compare, tool } = useEditor();
  const showBusy = busy && busy.task !== "analyze";
  return (
    <div className="relative overflow-hidden rounded-card border border-line bg-ivory-2" style={{ width: size, height: size }} data-testid="render-panel">
      {result ? (
        compare && sketch && tool !== "brush" ? (
          <ReactCompareSlider
            aria-label="Oldin va keyin taqqoslash"
            itemOne={<ReactCompareSliderImage src={sketch.image_url} alt="Eskiz" style={{ objectFit: "contain", background: TOKENS.surface }} />}
            itemTwo={<ReactCompareSliderImage src={result.image_url} alt="Render" style={{ objectFit: "contain" }} />}
            style={{ width: size, height: size }}
          />
        ) : (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={result.image_url} alt="AI render" className="h-full w-full object-contain" data-testid="render-image" />
            {tool === "brush" && <MaskCanvas size={size} />}
          </>
        )
      ) : (
        !showBusy && (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-8 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-white text-violet shadow-card">
              <Sparkles className="size-7" strokeWidth={1.5} aria-hidden />
            </span>
            <p className="serif text-[22px]">Render tugmasini bosing</p>
            <p className="text-subhead text-muted">Chapda eskiz yuklang yoki chizing, pastda qisqa tavsif yozing.</p>
          </div>
        )
      )}
      {result && label && (
        <div className="pointer-events-none absolute left-3 top-3 z-10 flex gap-1.5">
          <AiLabel n={label} />
        </div>
      )}
      {result && <div className="pointer-events-none absolute inset-0 rounded-[14px] ring-2 ring-inset ring-violet/30 rounded-card" aria-hidden />}
      {showBusy && <Staged task={busy.task} />}
    </div>
  );
}
