"use client";
import { apiFetch } from "@/lib/api-client";
import { Plus, Star, Upload, Users, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { AiLabel, Chip } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import type { VersionDTO, WorkDetailDTO } from "@/lib/data/types";
import { postJson } from "@/lib/editor/api";
import { useEditor } from "@/lib/editor/store";
import { buildVariantPalettes, PALETTES } from "@/lib/palettes";
import { FABRICS } from "@/lib/tags-dict";
import { cn } from "@/lib/utils";
import type { RunFn } from "./editor";

export interface VariantsTabProps {
  work: WorkDetailDTO;
  result: VersionDTO | null;
  byId: Map<string, VersionDTO>;
  aiIndex: Map<string, number>;
  run: RunFn;
  upsertVersions: (vs: VersionDTO[], patch?: Partial<WorkDetailDTO>) => void;
  setCurrent: (v: VersionDTO) => Promise<void>;
  update: (fn: (w: WorkDetailDTO) => WorkDetailDTO) => void;
}

export function VariantsTab({ work, result, byId, aiIndex, run, upsertVersions, setCurrent }: VariantsTabProps) {
  const busy = useEditor((s) => s.busy);
  const [selected, setSelected] = useState<string[]>([]);
  const [custom, setCustom] = useState<string[]>([]);
  const [fabric, setFabric] = useState<string | null>(null);
  const [print, setPrint] = useState<{ name: string; dataUrl: string } | null>(null);
  const printRef = useRef<HTMLInputElement>(null);

  // the latest batch of up to 4 variants
  const variants = useMemo(() => work.versions.filter((v) => v.kind === "variant").slice(-4), [work.versions]);
  // variants are always made from a non-variant base (the render or an edit of it)
  const base = result?.kind === "variant" && result.parent_id ? byId.get(result.parent_id) ?? result : result;

  if (!result) return <p className="p-2 text-subhead text-muted">Variantlar renderdan yaratiladi. Avval &ldquo;Render&rdquo; tugmasini bosing.</p>;

  async function makeVariants() {
    if (!base) return;
    await run("variants", async () => {
      const { versions, warning_uz } = await postJson<{ versions: VersionDTO[]; warning_uz?: string }>("/api/ai/variants", {
        work_id: work.id,
        base_version_id: base.id,
        palettes: buildVariantPalettes(selected, custom),
      });
      upsertVersions(versions);
      toast.success(versions.length === 4 ? "4 ta variant tayyor" : `${versions.length} ta variant tayyor (qolganlari chiqmadi)`);
      if (warning_uz) toast.info(warning_uz);
    });
  }

  async function star(v: VersionDTO) {
    upsertVersions([{ ...v, is_starred: !v.is_starred }]);
    const res = await apiFetch(`/api/versions/${v.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_starred: !v.is_starred }),
    }).catch(() => null);
    if (!res?.ok) toast.error("Saqlab bo'lmadi");
  }

  async function applyFabric() {
    if (!result || (!fabric && !print)) return;
    await run("fabric", async () => {
      const { version, warning_uz } = await postJson<{ version: VersionDTO; warning_uz?: string }>("/api/ai/fabric", {
        work_id: work.id,
        base_version_id: result.id,
        ...(print ? { print_image: print.dataUrl } : { fabric }),
      });
      upsertVersions([version], { current_version_id: version.id });
      useEditor.getState().set({ compare: false });
      toast.success("Mato qo'llandi");
      if (warning_uz) toast.info(warning_uz);
    });
  }

  const togglePalette = (n: string) => setSelected((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n].slice(-2)));

  return (
    <div className="space-y-6 p-1">
      <section aria-labelledby="pal-h" className="space-y-3">
        <h3 id="pal-h" className="text-headline">Rang variantlari</h3>
        <div className="flex flex-col gap-2" role="group" aria-label="Tayyor palitralar">
          {PALETTES.map((p) => (
            <button
              key={p.name}
              type="button"
              aria-pressed={selected.includes(p.name)}
              onClick={() => togglePalette(p.name)}
              className={cn(
                "pressable flex items-center justify-between gap-2 rounded-[12px] border px-3 py-2 text-left",
                selected.includes(p.name) ? "border-ink bg-surface" : "border-separator bg-surface/60 hover:bg-surface",
              )}
            >
              <span className="text-subhead">{p.name}</span>
              <span className="flex" aria-hidden>
                {p.hex.map((h) => (
                  <span key={h} className="-ml-1 size-5 rounded-full border-2 border-surface" style={{ background: h }} />
                ))}
              </span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-footnote text-muted">O&apos;z ranglaringiz:</span>
          {custom.map((h, i) => (
            <span key={i} className="inline-flex items-center gap-1 rounded-full border border-separator bg-surface py-0.5 pl-1 pr-1.5">
              <input
                type="color"
                value={h}
                aria-label={`${i + 1}-rang`}
                onChange={(e) => setCustom((c) => c.map((x, j) => (j === i ? e.target.value.toUpperCase() : x)))}
                className="size-6 cursor-pointer rounded-full border-0 bg-transparent p-0"
              />
              <span className="text-footnote">{h}</span>
              <button type="button" aria-label="Rangni olib tashlash" onClick={() => setCustom((c) => c.filter((_, j) => j !== i))} className="text-muted hover:text-ink">
                <X className="size-3.5" strokeWidth={1.75} />
              </button>
            </span>
          ))}
          {custom.length < 3 && (
            <Button size="sm" variant="plain" onClick={() => setCustom((c) => [...c, PALETTES[4].hex[0]])}>
              <Plus className="size-4" strokeWidth={1.75} aria-hidden /> HEX rang
            </Button>
          )}
        </div>
        <Button variant="ai" className="w-full" onClick={makeVariants} disabled={!!busy || (!selected.length && !custom.length)} loading={busy?.task === "variants"}>
          4 ta variant yaratish · 4 kredit
        </Button>

        {busy?.task === "variants" ? (
          <div className="grid grid-cols-2 gap-2" role="status" aria-label="Variantlar yaratilmoqda">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="ai-shimmer aspect-square rounded-[12px]" />
            ))}
          </div>
        ) : variants.length ? (
          <ul className="grid grid-cols-2 gap-2" aria-label="Variantlar">
            {variants.map((v) => {
              const isMain = work.current_version_id === v.id;
              return (
                <li key={v.id} className={cn("overflow-hidden rounded-[12px] border-2 bg-canvas", isMain ? "border-ai" : "border-transparent")}>
                  <div className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={v.image_url} alt={`Variant: ${v.params?.palette?.name ?? ""}`} className="aspect-square w-full object-contain" />
                    <AiLabel n={aiIndex.get(v.id) ?? 0} compact className="absolute left-1.5 top-1.5" />
                    <button
                      type="button"
                      onClick={() => star(v)}
                      aria-pressed={v.is_starred}
                      aria-label={v.is_starred ? "Tanlovdan olish" : "Tanlash (yulduzcha)"}
                      className="pressable absolute right-1.5 top-1.5 inline-flex size-8 items-center justify-center rounded-full bg-surface/90 shadow-sm"
                    >
                      <Star className={cn("size-4", v.is_starred ? "fill-ink text-ink" : "text-muted")} strokeWidth={1.75} />
                    </button>
                  </div>
                  <div className="flex items-center gap-1 bg-surface p-1.5">
                    <span className="flex flex-1" aria-hidden>
                      {(v.params?.palette?.hex ?? []).slice(0, 3).map((h) => (
                        <span key={h} className="-ml-0.5 size-3.5 rounded-full border border-surface first:ml-0" style={{ background: h }} />
                      ))}
                    </span>
                    <Button size="sm" variant={isMain ? "ai-plain" : "secondary"} className="h-7 px-2" disabled={isMain} onClick={() => setCurrent(v)}>
                      {isMain ? "Asosiy" : "Asosiy qilish"}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-footnote text-muted">1–2 ta palitra yoki 1–3 ta HEX rang tanlang.</p>
        )}
      </section>

      {variants.length >= 2 && (
        <Button
          className="w-full"
          onClick={async () => {
            try {
              const r = await postJson<{ url: string }>("/api/posts/from-variants", { work_id: work.id, version_ids: variants.map((v) => v.id), question: "Qaysi biri yaxshiroq?" });
              toast.success("So'rovnoma Hamjamiyatga joylandi");
              window.open(r.url, "_self");
            } catch (e) {
              toast.error((e as Error).message);
            }
          }}
        >
          <Users className="size-4" strokeWidth={1.75} aria-hidden /> Hamjamiyatdan so&apos;rash
        </Button>
      )}

      <section aria-labelledby="fab-h" className="space-y-3 border-t border-separator pt-5">
        <h3 id="fab-h" className="text-headline">Print va mato</h3>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Mato turi">
          {FABRICS.map((f) => (
            <Chip
              key={f.uz}
              selected={fabric === f.uz && !print}
              onClick={() => {
                setFabric(f.uz);
                setPrint(null);
              }}
            >
              {f.uz}
            </Chip>
          ))}
        </div>
        <input
          ref={printRef}
          type="file"
          accept="image/png,image/jpeg"
          className="sr-only"
          aria-label="Print rasmini tanlash"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            if (f.size > 10 * 1024 * 1024) return toast.error("Rasm 10 MB dan oshmasligi kerak.");
            const r = new FileReader();
            r.onload = () => setPrint({ name: f.name, dataUrl: String(r.result) });
            r.readAsDataURL(f);
          }}
        />
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={() => printRef.current?.click()}>
            <Upload className="size-4" strokeWidth={1.75} aria-hidden /> Print yuklash
          </Button>
          {print && <span className="truncate text-footnote text-muted">{print.name}</span>}
        </div>
        <Button variant="ai" className="w-full" onClick={applyFabric} disabled={!!busy || (!fabric && !print)} loading={busy?.task === "fabric"}>
          Matoni qo&apos;llash · 1 kredit
        </Button>
      </section>
    </div>
  );
}
