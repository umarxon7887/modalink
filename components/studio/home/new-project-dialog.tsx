"use client";
import { PenLine } from "lucide-react";
import { useState } from "react";
import { create } from "zustand";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { garmentSvg, type GarmentType } from "@/lib/demo-art/garment";
import { FIGURE_LABELS, PAPERS, type CroquisFigure, type PaperPreset } from "@/lib/studio/doc";
import { GARMENT_OPTIONS } from "@/lib/tags-dict";
import { cn } from "@/lib/utils";
import { useCreateWork } from "./new-work-button";

/** One dialog for the whole app: Studio "Chizishni boshlash", the phone "+" tab, empty states. */
export const useNewProject = create<{ open: boolean; forOffer: string | null; show: (forOffer?: string | null) => void; hide: () => void }>((set) => ({
  open: false,
  forOffer: null,
  show: (forOffer = null) => set({ open: true, forOffer }),
  hide: () => set({ open: false }),
}));

const FIGURES: (CroquisFigure | "none")[] = ["none", "female", "male", "child"];
const garmentIcon = (g: GarmentType) => `data:image/svg+xml;utf8,${encodeURIComponent(garmentSvg({ garment: g, colors: [] }, "sketch", 96))}`;

function Choice({ on, onClick, children, className, warm }: { on: boolean; onClick: () => void; children: React.ReactNode; className?: string; warm?: boolean }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onClick}
      className={cn(
        "flex min-h-11 items-center justify-center gap-2 rounded-[12px] border px-3 text-[13.5px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
        // selected = soft tint + thin border (no solid black); garment cards use the terracotta tint
        on ? (warm ? "border-[1.5px] border-terracotta bg-terracotta-soft text-terracotta-2" : "border-[1.5px] border-ink/60 bg-ivory-2 text-ink") : "border-line bg-white text-ink hover:bg-ivory",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function NewProjectDialog() {
  const { open, forOffer, hide } = useNewProject();
  return (
    <Dialog open={open} onOpenChange={(o) => !o && hide()}>
      {open && (
        <DialogContent title="Yangi loyiha" description="Kiyim turi, figura shabloni va varaqni tanlang — keyin darhol chizasiz." className="w-[min(620px,calc(100vw-24px))]">
          <NewProjectForm forOffer={forOffer} hide={hide} />
        </DialogContent>
      )}
    </Dialog>
  );
}

/** Mounted only while the dialog is open, so its state (and the create hook's busy flag) starts fresh each time. */
function NewProjectForm({ forOffer, hide }: { forOffer: string | null; hide: () => void }) {
  const { create: createWork, busy } = useCreateWork();
  const [title, setTitle] = useState("");
  const [garment, setGarment] = useState<GarmentType>("dress");
  const [figure, setFigure] = useState<CroquisFigure | "none">("female");
  const [view, setView] = useState<"front" | "back">("front");
  const [paper, setPaper] = useState<PaperPreset>("A3");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const work = await createWork({
      mode: "eskiz",
      title,
      garment_type: garment,
      paper,
      template: figure === "none" ? null : { figure, view },
      forOffer,
    });
    if (work) hide();
  }

  return (
          <form onSubmit={submit} className="flex flex-col gap-5" data-testid="new-project">
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-bold">Loyiha nomi</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={80}
                placeholder="Masalan: Bahorgi adras ko'ylak"
                className="h-11 rounded-input border border-line bg-white px-3.5 text-[14px] focus:border-ink focus:outline-none"
              />
            </label>

            <fieldset>
              <legend className="mb-2 text-[13px] font-bold">Kiyim turi</legend>
              <div role="radiogroup" aria-label="Kiyim turi" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {GARMENT_OPTIONS.map((g) => (
                  <Choice key={g.value} on={garment === g.value} warm onClick={() => setGarment(g.value)} className="flex-col gap-0.5 py-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img alt="" src={garmentIcon(g.value)} className="size-10 rounded-[8px] bg-ivory" />
                    {g.uz}
                  </Choice>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-[13px] font-bold">Figura shabloni</legend>
              <div role="radiogroup" aria-label="Figura shabloni" className="grid grid-cols-4 gap-2">
                {FIGURES.map((f) => (
                  <Choice key={f} on={figure === f} onClick={() => setFigure(f)}>
                    {f === "none" ? "Shablonsiz" : FIGURE_LABELS[f]}
                  </Choice>
                ))}
              </div>
              {figure !== "none" && (
                <div role="radiogroup" aria-label="Ko'rinish" className="mt-2 grid grid-cols-2 gap-2">
                  <Choice on={view === "front"} onClick={() => setView("front")}>
                    Old tomondan
                  </Choice>
                  <Choice on={view === "back"} onClick={() => setView("back")}>
                    Orqa tomondan
                  </Choice>
                </div>
              )}
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-[13px] font-bold">Varaq</legend>
              <div role="radiogroup" aria-label="Varaq" className="grid grid-cols-3 gap-2">
                {(Object.keys(PAPERS) as PaperPreset[]).map((p) => (
                  <Choice key={p} on={paper === p} onClick={() => setPaper(p)} className="flex-col gap-0 py-2">
                    {PAPERS[p].label}
                    <span className={cn("text-[11.5px] font-medium", "text-grey-1")}>
                      {p === "infinite" ? "chegarasiz" : `${PAPERS[p].w_cm}×${PAPERS[p].h_cm} sm`}
                    </span>
                  </Choice>
                ))}
              </div>
            </fieldset>

            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button type="button" variant="ghost" onClick={hide}>
                Bekor qilish
              </Button>
              <Button type="submit" size="lg" loading={busy} className="border-transparent bg-studio-cta text-white hover:bg-studio-cta-hover">
                {!busy && <PenLine className="size-4" strokeWidth={1.75} aria-hidden />}
                Chizishni boshlash
              </Button>
            </div>
          </form>
  );
}
