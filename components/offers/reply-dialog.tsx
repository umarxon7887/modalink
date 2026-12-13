"use client";
import { useAppRouter } from "@/components/page-data";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/misc";
import { Media, Spark } from "@/components/ui/ml";
import { toast } from "@/components/ui/toast";
import { postJson } from "@/lib/editor/api";
import { cn } from "@/lib/utils";

export interface MyWork {
  id: string;
  title: string;
  cover_url: string | null;
}

/** Reply dialog (spec §4.8): message, price, days and 1–3 own works; AI pre-selects the best 3. */
export function ReplyDialog({ offerId, works, contest }: { offerId: string; works: MyWork[]; contest: boolean }) {
  const router = useAppRouter();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [picking, setPicking] = useState(false);
  const [form, setForm] = useState({ message: "", price: "", days: "" });
  const [busy, setBusy] = useState(false);
  const max = contest ? 1 : 3;

  async function openDialog() {
    setOpen(true);
    if (picked.length || !works.length) return;
    setPicking(true);
    try {
      const { work_ids } = await postJson<{ work_ids: string[] }>(`/api/offers/${offerId}/pick-works`, {});
      setPicked(work_ids.slice(0, max));
    } catch {
      setPicked(works.slice(0, max).map((w) => w.id));
    } finally {
      setPicking(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!picked.length) return toast.error("Kamida bitta ishingizni biriktiring.");
    setBusy(true);
    try {
      await postJson(`/api/offers/${offerId}/applications`, {
        message_uz: form.message,
        price_uzs: form.price ? Number(form.price) : null,
        days: form.days ? Number(form.days) : null,
        work_ids: picked,
      });
      toast.success(contest ? "Ishingiz topshirildi" : "Javobingiz yuborildi");
      setOpen(false);
      router.refresh();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant="primary" size="lg" onClick={openDialog}>
        {contest ? "Ish topshirish" : "Javob berish"}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          title={contest ? "Tanlovga ish topshirish" : "Taklifga javob"}
          description={contest ? "Bitta nashr qilingan ishingizni tanlang." : "1–3 ta ishingizni biriktiring — AI eng moslarini oldindan tanladi."}
          className="w-[min(680px,calc(100vw-32px))]"
        >
          <form onSubmit={submit} className="space-y-4">
            <fieldset>
              <legend className="mb-2 flex items-center gap-1.5 text-[12.5px] font-semibold text-grey-1">
                Ishlaringiz
                {picking && (
                  <span className="inline-flex items-center gap-1 text-violet-2">
                    <Spark className="size-3.5 text-violet" /> AI tanlamoqda…
                  </span>
                )}
              </legend>
              {works.length ? (
                <div className="grid max-h-[260px] grid-cols-3 gap-2.5 overflow-y-auto sm:grid-cols-4" data-testid="reply-works">
                  {works.map((w) => {
                    const on = picked.includes(w.id);
                    return (
                      <label key={w.id} className={cn("relative cursor-pointer overflow-hidden rounded-[12px] border-2 bg-ivory-2 transition-colors", on ? "border-violet" : "border-transparent hover:border-line-2")}>
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={on}
                          aria-label={w.title}
                          onChange={() => setPicked((p) => (on ? p.filter((x) => x !== w.id) : [...p, w.id].slice(-max)))}
                        />
                        <Media src={w.cover_url} alt="" className="aspect-square w-full" sizes="150px" />
                        <span className="block truncate bg-white px-2 py-1.5 text-[12.5px] font-semibold text-ink">{w.title}</span>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[13.5px] text-grey-1">Avval Studio&apos;da ish yarating va nashr qiling.</p>
              )}
            </fieldset>
            <div>
              <Label htmlFor="reply-msg">Xabaringiz</Label>
              <Textarea id="reply-msg" rows={3} required minLength={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Milliy naqsh bilan ishlash tajribam bor, 10 kunda topshiraman." />
            </div>
            {!contest && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="reply-price">Narx (so&apos;m)</Label>
                  <Input id="reply-price" type="number" min={0} step={50000} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="reply-days">Muddat (kun)</Label>
                  <Input id="reply-days" type="number" min={1} max={365} value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} />
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setOpen(false)}>
                Bekor qilish
              </Button>
              <Button type="submit" variant="primary" loading={busy} disabled={!picked.length}>
                {contest ? "Topshirish" : "Javob yuborish"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
