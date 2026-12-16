"use client";
import { siteUrl } from "@/lib/api-client";
import { CheckCircle2, Copy, ExternalLink, Sparkles } from "lucide-react";
import Link from "next/link";
import { useAppRouter } from "@/components/page-data";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, SegmentedControl, Textarea } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import type { Visibility, WorkDetailDTO } from "@/lib/data/types";
import { postJson } from "@/lib/editor/api";
import { useEditor } from "@/lib/editor/store";
import type { Tags } from "@/lib/schemas/analyze";
import { cn } from "@/lib/utils";
import { useAnalyze } from "./advisor-tab";
import type { RunFn } from "./editor";
import { TagEditor } from "./tags-tab";

const KIND: Record<string, string> = { sketch: "Eskiz", render: "Render", variant: "Variant", edit: "Tahrir", fabric: "Mato" };

/** Default story (spec F7): sketch → first render → starred variants → current. */
function defaultStory(work: WorkDetailDTO): string[] {
  const vs = work.versions;
  const current = vs.find((v) => v.id === work.current_version_id);
  if (current?.params?.idea) return [current.id];
  const out: string[] = [];
  const sketch = [...vs].reverse().find((v) => v.kind === "sketch");
  if (sketch) out.push(sketch.id);
  const render = vs.find((v) => v.kind === "render");
  if (render) out.push(render.id);
  vs.filter((v) => v.kind === "variant" && v.is_starred).forEach((v) => out.push(v.id));
  if (current && current.kind !== "sketch") out.push(current.id);
  return [...new Set(out)];
}

export function PublishDialog({
  open,
  onOpenChange,
  work,
  run,
  update,
  forOffer = null,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  work: WorkDetailDTO;
  run: RunFn;
  update: (fn: (w: WorkDetailDTO) => WorkDetailDTO) => void;
  forOffer?: string | null;
}) {
  const router = useAppRouter();
  const busy = useEditor((s) => s.busy);
  const current = work.versions.find((v) => v.id === work.current_version_id) ?? null;
  const result = current && current.kind !== "sketch" ? current : null;
  const analyze = useAnalyze(work, result, run, update);
  const [title, setTitle] = useState(work.title);
  const [description, setDescription] = useState(work.description ?? "");
  const [tags, setTags] = useState<Tags | null>(work.tags_uz as Tags | null);
  const [cover, setCover] = useState<string | null>(result?.id ?? null);
  const [story, setStory] = useState<string[]>(() => defaultStory(work));
  const [visibility, setVisibility] = useState<Visibility>(work.visibility);
  const [publishing, setPublishing] = useState(false);
  const [done, setDone] = useState<{ url: string; visibility: Visibility } | null>(null);
  const [submitToContest, setSubmitToContest] = useState(!!forOffer);
  const started = useRef(false);

  // F6: tags + AI-filled title/description before publishing
  useEffect(() => {
    if (!open) {
      started.current = false;
      return;
    }
    if (started.current) return;
    started.current = true;
    setDone(null);
    setCover(result?.id ?? null);
    setStory(defaultStory(work));
    setVisibility(work.visibility);
    const fill = (w: { title: string; description: string | null; tags_uz: unknown }) => {
      setTitle(w.title);
      setDescription(w.description ?? "");
      setTags(w.tags_uz as Tags | null);
    };
    if (work.tags_uz) fill(work);
    else void analyze().then((w) => w && fill(w));
  }, [open, work, result, analyze]);

  const choices = useMemo(() => work.versions.filter((v) => v.kind !== "sketch"), [work.versions]);
  const analyzing = busy?.task === "analyze";

  async function publish() {
    if (!cover || !story.length) return toast.error("Muqova va kamida bitta hikoya bosqichini tanlang.");
    setPublishing(true);
    try {
      const ordered = work.versions.filter((v) => story.includes(v.id)).map((v) => v.id);
      const res = await postJson<{ slug: string; url: string }>(`/api/works/${work.id}/publish`, {
        title: title.trim() || "Nomsiz ish",
        description,
        tags_uz: tags ?? undefined,
        cover_version_id: cover,
        story_version_ids: ordered,
        visibility,
      });
      update((w) => ({ ...w, status: "published", slug: res.slug, title, description, visibility, tags_uz: tags ?? w.tags_uz, cover_version_id: cover, story_version_ids: ordered }));
      // spec §4.5c: publishing from /studio?for_offer= submits the work to the contest
      if (forOffer && submitToContest && visibility === "public") {
        try {
          await postJson(`/api/offers/${forOffer}/applications`, { message_uz: "Tanlovga Studio'da yaratilgan ish.", work_ids: [work.id] });
          toast.success("Ish tanlovga topshirildi");
        } catch (e) {
          toast.error((e as Error).message);
        }
      }
      setDone({ url: res.url, visibility });
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setPublishing(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {done ? (
        <DialogContent title={done.visibility === "public" ? "Ishingiz Katalogda!" : "Ishingiz nashr qilindi"} description={done.visibility === "public" ? "Bizneslar uni Katalogda va profilingizda ko'radi." : "Faqat havolasi bor odamlar ko'radi, Katalogda chiqmaydi."}>
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <CheckCircle2 className="size-14 text-primary" strokeWidth={1.5} aria-hidden />
            <div className="flex w-full flex-col gap-2 sm:flex-row">
              <Link href={done.url} className={cn(buttonVariants({ variant: "primary", size: "lg" }), "flex-1")}>
                <ExternalLink className="size-4" strokeWidth={1.75} aria-hidden /> Loyiha sahifasini ko&apos;rish
              </Link>
              <Button
                size="lg"
                className="flex-1"
                onClick={async () => {
                  await navigator.clipboard?.writeText(siteUrl(done.url)).catch(() => undefined);
                  toast.success("Havola nusxalandi");
                }}
              >
                <Copy className="size-4" strokeWidth={1.75} aria-hidden /> Havolani nusxalash
              </Button>
            </div>
          </div>
        </DialogContent>
      ) : (
        <DialogContent title="Portfolioga nashr" description="AI nom, tavsif va teglarni to'ldirdi — tekshirib, o'zingizga moslang." className="w-[min(760px,calc(100vw-32px))]">
          <div className="grid gap-5 md:grid-cols-[1fr_260px]">
            <div className="space-y-4">
              <div>
                <Label htmlFor="pub-title">Nom</Label>
                <Input id="pub-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} disabled={analyzing} />
              </div>
              <div>
                <Label htmlFor="pub-desc">Tavsif</Label>
                <Textarea id="pub-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={600} disabled={analyzing} />
              </div>
              <div>
                <p className="mb-1.5 text-footnote font-medium text-muted">Teglar</p>
                {analyzing ? (
                  <div className="ai-shimmer flex h-24 items-center justify-center gap-2 rounded-[12px] text-subhead text-ai" role="status">
                    <Sparkles className="size-4" strokeWidth={1.75} aria-hidden /> AI teglar va tavsifni tayyorlamoqda…
                  </div>
                ) : tags ? (
                  <TagEditor value={tags} onChange={setTags} />
                ) : (
                  <p className="text-footnote text-muted">Teglar nashr paytida avtomatik yaratiladi.</p>
                )}
              </div>
            </div>
            <div className="space-y-4">
              <fieldset>
                <legend className="mb-1.5 text-footnote font-medium text-muted">Muqova</legend>
                <div className="grid max-h-[232px] grid-cols-3 gap-1.5 overflow-y-auto pr-0.5">
                  {choices.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      aria-pressed={cover === v.id}
                      aria-label={`Muqova: ${KIND[v.kind]}`}
                      onClick={() => setCover(v.id)}
                      className={cn("overflow-hidden rounded-[10px] border-2 bg-canvas", cover === v.id ? "border-primary" : "border-transparent")}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={v.image_url} alt="" className="aspect-square w-full object-contain" />
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-1.5 text-footnote font-medium text-muted">Hikoya bosqichlari</legend>
                <div className="grid max-h-[232px] grid-cols-3 gap-1.5 overflow-y-auto pr-0.5">
                  {work.versions.map((v) => {
                    const on = story.includes(v.id);
                    return (
                      <label key={v.id} className={cn("relative cursor-pointer overflow-hidden rounded-[10px] border-2 bg-canvas", on ? "border-ink" : "border-transparent opacity-60")}>
                        <input type="checkbox" className="sr-only" checked={on} onChange={() => setStory((s) => (on ? s.filter((x) => x !== v.id) : [...s, v.id]))} aria-label={`Hikoyada ko'rsatish: ${KIND[v.kind]}`} />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={v.image_url} alt="" className="aspect-square w-full object-contain" />
                        <span className="block bg-surface px-1 text-[13px] leading-5">{KIND[v.kind]}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              <div>
                <p className="mb-1.5 text-footnote font-medium text-muted">Ko&apos;rinish</p>
                <SegmentedControl
                  label="Ko'rinish"
                  value={visibility}
                  onChange={setVisibility}
                  options={[
                    { value: "public", label: "Ommaviy" },
                    { value: "link", label: "Faqat havola orqali" },
                  ]}
                />
              </div>
            </div>
          </div>
          {forOffer && (
            <label className="mt-4 flex items-center gap-2 text-subhead">
              <input type="checkbox" className="size-4 accent-ink" checked={submitToContest} onChange={(e) => setSubmitToContest(e.target.checked)} />
              Nashrdan keyin tanlovga topshirish
            </label>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="plain" onClick={() => onOpenChange(false)}>
              Bekor qilish
            </Button>
            <Button variant="primary" size="lg" onClick={publish} loading={publishing} disabled={analyzing || !cover}>
              Nashr qilish
            </Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
