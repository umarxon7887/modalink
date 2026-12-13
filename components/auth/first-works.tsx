"use client";
import { apiFetch } from "@/lib/api-client";
import { ImagePlus, X } from "lucide-react";
import Link from "next/link";
import { useAppRouter } from "@/components/page-data";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { AIBox, Pill, Spark } from "@/components/ui/ml";
import { toast } from "@/components/ui/toast";
import type { StyleSummary } from "@/lib/data/types";
import { cn } from "@/lib/utils";

type Slot = { file: File; url: string } | null;

/** Three optional upload slots; one request uploads, analyses and publishes them, then shows the AI style summary. */
export function FirstWorks({ next, handle }: { next: string; handle: string }) {
  const router = useAppRouter();
  const [slots, setSlots] = useState<Slot[]>([null, null, null]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ style_summary: StyleSummary | null; works: { title: string }[] } | null>(null);
  const files = slots.filter((s): s is NonNullable<Slot> => !!s);

  function pick(i: number, file: File | undefined) {
    if (!file) return;
    if (!/^image\/(png|jpeg)$/.test(file.type)) return toast.error("Faqat PNG yoki JPG rasm yuklang.");
    if (file.size > 10 * 1024 * 1024) return toast.error("Rasm 10 MB dan oshmasligi kerak.");
    setSlots((s) => s.map((x, j) => (j === i ? (x && URL.revokeObjectURL(x.url), { file, url: URL.createObjectURL(file) }) : x)));
  }

  async function upload() {
    setBusy(true);
    const fd = new FormData();
    for (const s of files) fd.append("files", s.file);
    const res = await apiFetch("/api/onboarding/works", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return toast.error(data.error?.message_uz ?? "Yuklab bo'lmadi");
    setDone(data);
    router.refresh();
  }

  if (done) {
    const styles = done.style_summary?.styles ?? [];
    return (
      <AIBox title="AI uslubingizni aniqladi" className="space-y-4 p-6" role="status" data-testid="first-works-done">
        <p className="text-[14.5px] text-ink">
          {done.works.length} ta ish profilingizga qo&apos;shildi: {done.works.map((w) => `«${w.title}»`).join(", ")}.
        </p>
        {styles.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {styles.map((s) => (
              <li key={s.name}>
                <Pill tone="violet">
                  {s.name} · {s.share}%
                </Pill>
              </li>
            ))}
          </ul>
        )}
        {(done.style_summary?.palette ?? []).length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-[12.5px] font-semibold text-grey-1">Palitra:</span>
            {done.style_summary!.palette.map((h) => (
              <span key={h} title={h} className="size-6 rounded-md border border-black/10" style={{ background: h }} />
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2.5 pt-1">
          <Link href={next} className={buttonVariants({ variant: "primary" })}>
            Davom etish
          </Link>
          <Link href={`/d/${handle}`} className={buttonVariants({ variant: "secondary" })}>
            Profilni ko&apos;rish
          </Link>
        </div>
      </AIBox>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3.5">
        {slots.map((s, i) => (
          <div key={i} className="relative">
            <label
              className={cn(
                "flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-card border-2 border-dashed border-line-2 bg-white text-[13px] font-semibold text-grey-1 transition-colors focus-within:ring-2 focus-within:ring-violet hover:border-violet-line hover:bg-ivory",
                s && "border-solid border-line",
              )}
            >
              <input type="file" accept="image/png,image/jpeg" className="sr-only" aria-label={`${i + 1}-ish rasmi`} onChange={(e) => pick(i, e.target.files?.[0])} />
              {s ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.url} alt="" className="size-full object-cover" />
              ) : (
                <>
                  <span className="grid size-11 place-items-center rounded-full bg-ivory-2 text-violet">
                    <ImagePlus className="size-5" strokeWidth={1.6} aria-hidden />
                  </span>
                  {i + 1}-ish
                </>
              )}
            </label>
            {s && (
              <button
                type="button"
                aria-label={`${i + 1}-ishni olib tashlash`}
                onClick={() => setSlots((x) => x.map((y, j) => (j === i ? (URL.revokeObjectURL(s.url), null) : y)))}
                className="absolute right-2 top-2 rounded-full border border-line bg-white p-1.5 text-ink shadow-card hover:bg-ivory"
              >
                <X className="size-4" strokeWidth={2} />
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ai" size="lg" loading={busy} disabled={!files.length} onClick={upload}>
          {!busy && <Spark className="size-4" />} Yuklash va uslubni aniqlash
        </Button>
        <Link href={next} className={buttonVariants({ variant: "plain", size: "lg" })}>
          Hozircha o&apos;tkazib yuborish
        </Link>
      </div>
    </div>
  );
}
