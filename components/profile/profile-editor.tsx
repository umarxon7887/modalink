"use client";
import { apiFetch } from "@/lib/api-client";
import { Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { useAppRouter } from "@/components/page-data";
import { useState } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Chip, Input, Label, Textarea } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import type { Service } from "@/lib/data/types";
import { cn } from "@/lib/utils";

const OPEN = [
  { v: "freelance", l: "Frilans" },
  { v: "internship", l: "Amaliyot" },
  { v: "fulltime", l: "Doimiy ish" },
  { v: "contest", l: "Tanlovlar" },
];

/** Owner-only sheet to edit services, favourite work + quote, education and open_to (spec §4.3). */
export function ProfileEditor({
  initial,
  works,
  autoOpen = false,
}: {
  initial: { services: Service[]; favorite_work_id: string | null; favorite_quote: string | null; education_uz: string | null; open_to: string[] };
  works: { id: string; title: string; cover_url: string | null }[];
  autoOpen?: boolean;
}) {
  const router = useAppRouter();
  const [open, setOpen] = useState(autoOpen);
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  const setSvc = (i: number, patch: Partial<Service>) => setV({ ...v, services: v.services.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const num = (s: string) => (s === "" ? null : Number(s));
  const [pricing, setPricing] = useState<number | null>(null);
  const [why, setWhy] = useState<Record<number, string>>({});

  async function aiPrice(i: number) {
    const title = v.services[i]?.title_uz.trim();
    if (!title || title.length < 2) return toast.error("Avval xizmat nomini yozing.");
    setPricing(i);
    const res = await apiFetch("/api/ai/price", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title_uz: title }) });
    const data = await res.json().catch(() => ({}));
    setPricing(null);
    if (!res.ok) return toast.error(data.error?.message_uz ?? "Narx taklif qilinmadi");
    const a = data.advice as { price_from: number; price_to: number; days: number; why_uz: string };
    setSvc(i, { price_from: a.price_from, price_to: a.price_to, days: a.days });
    setWhy((w) => ({ ...w, [i]: a.why_uz }));
  }

  async function save() {
    setBusy(true);
    const res = await apiFetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(v) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return toast.error(data.error?.message_uz ?? "Saqlab bo'lmadi");
    toast.success("Profil yangilandi");
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <Button size="lg" onClick={() => setOpen(true)} className="no-print">
        <Pencil className="size-4" strokeWidth={1.75} aria-hidden /> Profilni tahrirlash
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Profilni tahrirlash" className="w-[min(720px,calc(100vw-32px))]">
          <div className="space-y-5">
            <fieldset>
              <legend className="mb-1.5 text-footnote font-medium text-muted">Nimaga ochiqsiz?</legend>
              <div className="flex flex-wrap gap-2">
                {OPEN.map((o) => (
                  <Chip key={o.v} selected={v.open_to.includes(o.v)} onClick={() => setV({ ...v, open_to: v.open_to.includes(o.v) ? v.open_to.filter((x) => x !== o.v) : [...v.open_to, o.v] })}>
                    {o.l}
                  </Chip>
                ))}
              </div>
            </fieldset>
            <fieldset className="space-y-2">
              <legend className="mb-1.5 text-footnote font-medium text-muted">Xizmatlar</legend>
              {v.services.map((s, i) => (
                <div key={i} className="grid grid-cols-[1fr_110px_110px_80px_40px] items-end gap-2">
                  <div>
                    <Label htmlFor={`svc-t-${i}`}>Nomi</Label>
                    <Input id={`svc-t-${i}`} value={s.title_uz} onChange={(e) => setSvc(i, { title_uz: e.target.value })} placeholder="Eskizdan tech packgacha" />
                  </div>
                  <div>
                    <Label htmlFor={`svc-f-${i}`}>Narx dan</Label>
                    <Input id={`svc-f-${i}`} type="number" min={0} step={100000} value={s.price_from ?? ""} onChange={(e) => setSvc(i, { price_from: num(e.target.value) })} />
                  </div>
                  <div>
                    <Label htmlFor={`svc-to-${i}`}>gacha</Label>
                    <Input id={`svc-to-${i}`} type="number" min={0} step={100000} value={s.price_to ?? ""} onChange={(e) => setSvc(i, { price_to: num(e.target.value) })} />
                  </div>
                  <div>
                    <Label htmlFor={`svc-d-${i}`}>Kun</Label>
                    <Input id={`svc-d-${i}`} type="number" min={1} value={s.days ?? ""} onChange={(e) => setSvc(i, { days: num(e.target.value) })} />
                  </div>
                  <IconButton label="Xizmatni o'chirish" onClick={() => setV({ ...v, services: v.services.filter((_, j) => j !== i) })}>
                    <Trash2 className="size-4" strokeWidth={1.75} />
                  </IconButton>
                  <div className="col-span-5 flex items-center gap-2">
                    <Button size="sm" variant="ai-plain" loading={pricing === i} disabled={pricing !== null} onClick={() => aiPrice(i)}>
                      <Sparkles className="size-3.5" strokeWidth={1.75} aria-hidden /> AI narx taklif qiladi
                    </Button>
                    {why[i] && (
                      <p className="min-w-0 flex-1 text-footnote text-ink" role="status" data-testid="price-why">
                        {why[i]}
                      </p>
                    )}
                  </div>
                </div>
              ))}
              {v.services.length < 6 && (
                <Button size="sm" variant="plain" onClick={() => setV({ ...v, services: [...v.services, { title_uz: "", price_from: null, price_to: null, days: null }] })}>
                  <Plus className="size-4" strokeWidth={1.75} aria-hidden /> Xizmat qo&apos;shish
                </Button>
              )}
            </fieldset>
            <fieldset>
              <legend className="mb-1.5 text-footnote font-medium text-muted">Mening sevimli ishim</legend>
              <div className="grid max-h-40 grid-cols-5 gap-2 overflow-y-auto">
                {works.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    aria-pressed={v.favorite_work_id === w.id}
                    aria-label={w.title}
                    onClick={() => setV({ ...v, favorite_work_id: v.favorite_work_id === w.id ? null : w.id })}
                    className={cn("overflow-hidden rounded-[10px] border-2 bg-canvas", v.favorite_work_id === w.id ? "border-primary" : "border-transparent")}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={w.cover_url ?? ""} alt="" className="aspect-square w-full object-cover" />
                  </button>
                ))}
              </div>
              <Label htmlFor="fav-quote" className="mt-2">Iqtibos</Label>
              <Textarea id="fav-quote" rows={2} maxLength={240} value={v.favorite_quote ?? ""} onChange={(e) => setV({ ...v, favorite_quote: e.target.value || null })} placeholder="Bu ishda buvimning sandig'idagi adrasni zamonaviy siluetga ko'chirdim." />
            </fieldset>
            <div>
              <Label htmlFor="edu">Ta&apos;lim va tajriba</Label>
              <Textarea id="edu" rows={3} maxLength={600} value={v.education_uz ?? ""} onChange={(e) => setV({ ...v, education_uz: e.target.value || null })} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="plain" onClick={() => setOpen(false)}>
                Bekor qilish
              </Button>
              <Button variant="primary" onClick={save} loading={busy}>
                Saqlash
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
