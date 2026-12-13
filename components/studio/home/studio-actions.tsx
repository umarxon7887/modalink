"use client";
import { assetUrl } from "@/lib/api-client";
import { Plus, Sparkles } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import { type ToolKey, useCreateWork } from "./new-work-button";

export function NewWorkButton({ label = "Yangi ish", size = "lg", forOffer = null }: { label?: string; size?: "md" | "lg"; forOffer?: string | null }) {
  const { create, busy } = useCreateWork();
  return (
    <Button variant="primary" size={size} loading={busy} onClick={() => create(undefined, forOffer)}>
      {!busy && <Plus className="size-5" strokeWidth={1.75} aria-hidden />}
      {label}
    </Button>
  );
}

interface Tool {
  key: ToolKey | "moodboard";
  title: string;
  text: string;
  cost: string;
  before: string;
  after?: string;
  soon?: boolean;
}

const TOOLS: Tool[] = [
  { key: "render", title: "Eskizdan render", text: "Qo'lda chizilgan eskiz bir bosishda real kiyim fotosuratiga aylanadi.", cost: "1 kredit", before: "render-before", after: "render-after" },
  { key: "variants", title: "Rang variantlari", text: "Tayyor palitralardan 4 ta rang varianti birdaniga.", cost: "4 kredit", before: "variants" },
  { key: "brush", title: "Cho'tka bilan tahrir", text: "Joyni belgilang, bir so'z yozing — faqat o'sha joy o'zgaradi.", cost: "1 kredit", before: "brush-before", after: "brush-after" },
  { key: "fabric", title: "Print va mato almashtirish", text: "Zig'ir, ipak, adras yoki o'z printingizni qo'llang.", cost: "1 kredit", before: "fabric-before", after: "fabric-after" },
  { key: "advisor", title: "AI maslahatchi", text: "Kuchli tomonlar, maslahatlar va qaysi bizneslarga mosligi.", cost: "bepul", before: "advisor" },
  { key: "moodboard", title: "Moodboard", text: "Ilhom rasmlaridan palitra va teglar.", cost: "", before: "moodboard", soon: true },
];

function Thumb({ name, alt }: { name: string; alt: string }) {
  return <Image src={assetUrl(`/demo/tools/${name}.png`)} alt={alt} width={360} height={360} loading="eager" className="h-full w-full rounded-[12px] bg-canvas object-contain" />;
}

export function ToolCards() {
  const { create, busy } = useCreateWork();
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {TOOLS.map((t, i) => {
        const main = i === 0;
        return (
          <button
            key={t.key}
            type="button"
            disabled={t.soon || busy}
            onClick={() => !t.soon && create(t.key as ToolKey)}
            aria-label={`${t.title}${t.soon ? " (tez orada)" : ""}`}
            className={cn(
              "pressable group flex flex-col rounded-card bg-surface p-3 text-left shadow-card hover:shadow-pop disabled:cursor-default",
              (main || t.soon) && "sm:col-span-2",
              t.soon && "opacity-70",
            )}
          >
            <div className={cn("grid h-44 gap-2", t.after ? "grid-cols-2" : "grid-cols-1")}>
              <div className="relative overflow-hidden rounded-[12px]">
                <Thumb name={t.before} alt="" />
                {t.after && <span className="absolute left-2 top-2 rounded-full bg-surface/90 px-2 py-0.5 text-footnote text-muted">Oldin</span>}
              </div>
              {t.after && (
                <div className="relative overflow-hidden rounded-[12px]">
                  <Thumb name={t.after} alt="" />
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-ai px-2 py-0.5 text-footnote font-medium text-white">
                    <Sparkles className="size-3" strokeWidth={1.75} aria-hidden /> Keyin
                  </span>
                </div>
              )}
            </div>
            <div className="flex items-start justify-between gap-2 px-1 pb-1 pt-3">
              <div>
                <h3 className={cn(main ? "text-title2" : "text-headline")}>{t.title}</h3>
                <p className="mt-0.5 text-subhead text-muted">{t.text}</p>
              </div>
              {t.soon ? <Badge>Tez orada</Badge> : <span className="shrink-0 whitespace-nowrap text-footnote text-muted">{t.cost}</span>}
            </div>
          </button>
        );
      })}
    </div>
  );
}
