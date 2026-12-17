"use client";
import { Eye, Lock, Ruler, Scissors, Shirt } from "lucide-react";
import { GARMENT_LABELS, type GarmentType } from "@/lib/demo-art/garment";
import { FIGURE_LABELS, VIEW_LABELS, paperLabel, type StudioDoc } from "@/lib/studio/doc";

const SW = 1.75;

function Soon({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-[14px] bg-ivory px-5 py-8 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-white text-ink shadow-card">{icon}</span>
      <p className="serif text-[19px]">{title}</p>
      <p className="text-[13px] leading-relaxed text-grey-1">{text}</p>
    </div>
  );
}

/** Eskiz → "Qatlamlar": the document's layers (read-only in stage 1; the layer engine is stage 2). */
export function LayersPanel({ doc, garment }: { doc: StudioDoc | null; garment: GarmentType }) {
  const layers = [...(doc?.layers ?? [])].reverse();
  return (
    <div className="flex flex-col gap-4">
      <ul aria-label="Qatlamlar" className="flex flex-col gap-1">
        {layers.map((l) => (
          <li key={l.id} className="flex min-h-11 items-center gap-2.5 rounded-[12px] border border-line px-3 text-[13.5px] font-semibold">
            <Eye className="size-4 text-grey-1" strokeWidth={SW} aria-label="Ko'rinadi" />
            <span className="flex-1">{l.name}</span>
            {l.locked && <Lock className="size-4 text-grey-1" strokeWidth={SW} aria-label="Qulflangan" />}
          </li>
        ))}
        {!layers.length && <li className="text-[13px] text-grey-1">Bu ish eski muharrirda yaratilgan — qatlamlar 2-bosqichda qo&apos;shiladi.</li>}
      </ul>
      <p className="text-[12.5px] leading-relaxed text-grey-1">Qatlam qo&apos;shish, tartiblash, shaffoflik va aralashtirish keyingi yangilanishda.</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 border-t border-line pt-3 text-[13px]">
        <dt className="text-grey-1">Kiyim</dt>
        <dd className="font-semibold">{GARMENT_LABELS[garment]?.uz}</dd>
        <dt className="text-grey-1">Varaq</dt>
        <dd className="font-semibold">{doc ? paperLabel(doc.paper) : "—"}</dd>
        <dt className="text-grey-1">Figura</dt>
        <dd className="font-semibold">{doc?.template ? `${FIGURE_LABELS[doc.template.figure]} · ${VIEW_LABELS[doc.template.view]}` : "Shablonsiz"}</dd>
      </dl>
    </div>
  );
}

/** Eskiz → "Mato" (?panel=mato): fabric try-on arrives in stage 3. */
export function FabricPanel() {
  return (
    <div className="flex flex-col gap-4" data-testid="mato-panel">
      <Soon icon={<Shirt className="size-6" strokeWidth={SW} aria-hidden />} title="Mato sinash tez orada" text="Bu yerda kutubxona va o'z matolaringizni eskizdagi sohalarga qo'yasiz: adras, atlas, ikat, zig'ir va boshqalar." />
      <ul aria-label="Mato namunalari" className="grid grid-cols-4 gap-2">
        {["#B76E50", "#527763", "#E8DDC8", "#2F3B5C"].map((c) => (
          <li key={c} className="aspect-square rounded-[10px] border border-line" style={{ background: c }} />
        ))}
      </ul>
    </div>
  );
}

/** Lekalo → "Bo'laklar" (stage 4). */
export function PiecesPanel() {
  return <Soon icon={<Scissors className="size-6" strokeWidth={SW} aria-hidden />} title="Bo'laklar yo'q" text="Lekalo rejimida bazaviy lekalolar, chok haqi va razmer qatori shu panelda bo'ladi." />;
}

/** Canvas for Lekalo in stage 1. */
export function LekaloEmpty() {
  return (
    <div className="m-auto flex max-w-[420px] flex-col items-center gap-3 rounded-[22px] border border-line bg-white/90 px-8 py-10 text-center shadow-card" data-testid="lekalo-empty">
      <span className="grid size-14 place-items-center rounded-full bg-ivory text-ink">
        <Ruler className="size-7" strokeWidth={SW} aria-hidden />
      </span>
      <h2 className="text-[26px]">Lekalo tez orada</h2>
      <p className="text-[14px] leading-relaxed text-grey-1">Eskizdan lekalo: bazaviy bo&apos;laklar, chok haqi, razmer qatori va 1:1 PDF eksport. Hozircha Eskiz yoki AI ko&apos;rinish rejimida ishlang.</p>
    </div>
  );
}
