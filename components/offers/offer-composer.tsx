"use client";
import { apiFetch } from "@/lib/api-client";
import { ImagePlus, Mic, Sparkles, Users } from "lucide-react";
import { useAppRouter } from "@/components/page-data";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Card, Chip, Input, Label, SegmentedControl, Textarea } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { formatUzs } from "@/lib/brief-parse";
import { postJson } from "@/lib/editor/api";
import { type Brief, type BriefQuestion, type BriefResult, OFFER_TYPE_UZ, OFFER_TYPES, type OfferType } from "@/lib/schemas/platform";
import { cn } from "@/lib/utils";

/** Live designer preview (filled by /api/offers/preview-matches in stage 3). */
export interface MatchPreview {
  count: number;
  designers: { id: string; full_name: string; avatar_url: string | null; score: number }[];
}

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  start: () => void;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
};

function BriefField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_1fr] items-center gap-3 border-b border-separator/70 py-2 last:border-0">
      <span className="text-footnote text-muted">{label}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

const inputCls = "h-8 w-full rounded-[8px] border border-transparent bg-transparent px-2 text-subhead hover:border-separator focus:border-ai focus:bg-surface focus:outline-none";

async function previewMatches(r: BriefResult): Promise<MatchPreview | null> {
  const res = await apiFetch("/api/offers/preview-matches", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ brief: r.brief, tags: r.tags }),
  });
  return res.ok ? res.json() : null;
}

export function OfferComposer({ initialType = "freelance" }: { initialType?: OfferType }) {
  const router = useAppRouter();
  const [type, setType] = useState<OfferType>(initialType);
  const [text, setText] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [result, setResult] = useState<BriefResult | null>(null);
  const [answered, setAnswered] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<null | "brief" | "refine" | "publish" | "draft">(null);
  const [contest, setContest] = useState({ prize_uz: "", close: "", judge: 60 });
  const [matches, setMatches] = useState<MatchPreview | null>(null);
  // Web Speech API (uz-UZ); hidden where unsupported. Server snapshot = false avoids hydration mismatch.
  const speech = useSyncExternalStore(
    () => () => undefined,
    () => {
      const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
      return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
    },
    () => false,
  );
  const fileRef = useRef<HTMLInputElement>(null);

  // re-match on every brief change, debounced 1 s (spec §4.7)
  useEffect(() => {
    if (!result) return;
    const t = setTimeout(() => {
      previewMatches(result).then(setMatches).catch(() => undefined);
    }, 1000);
    return () => clearTimeout(t);
  }, [result]);

  function listen() {
    const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "uz-UZ";
    r.interimResults = false;
    r.onresult = (e) => setText((t) => `${t} ${e.results[0][0].transcript}`.trim());
    r.start();
    toast.info("Gapiring…");
  }

  async function makeBrief() {
    if (text.trim().length < 10) return toast.error("So'rovingizni biroz batafsilroq yozing.");
    setBusy("brief");
    try {
      const r = await postJson<BriefResult>("/api/ai/brief", { text, type, ...(image ? { image } : {}) });
      setResult(r);
      setAnswered({});
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function answer(q: BriefQuestion, a: string) {
    if (!result) return;
    setBusy("refine");
    try {
      const { brief } = await postJson<{ brief: Brief }>("/api/ai/brief/refine", { brief: result.brief, question_id: q.id, question_uz: q.question_uz, answer: a });
      setResult({ ...result, brief });
      setAnswered((x) => ({ ...x, [q.id]: a }));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const setBrief = (patch: Partial<Brief>) => result && setResult({ ...result, brief: { ...result.brief, ...patch } });

  async function save(publish: boolean) {
    if (!result) return;
    setBusy(publish ? "publish" : "draft");
    try {
      const { offer } = await postJson<{ offer: { id: string } }>("/api/offers", {
        type,
        raw_request: text,
        brief: { ...result.brief, type },
        tags: result.tags,
        tags_uz: result.tags_uz,
        ...(type === "contest"
          ? {
              prize_uz: contest.prize_uz || undefined,
              submissions_close_at: contest.close ? new Date(`${contest.close}T23:59:00+05:00`).toISOString() : undefined,
              judge_weight: contest.judge / 100,
            }
          : {}),
      });
      if (publish) await postJson(`/api/offers/${offer.id}/publish`, {});
      toast.success(publish ? "Taklif e'lon qilindi" : "Qoralama saqlandi");
      router.push(`/takliflar/${offer.id}`);
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(null);
    }
  }

  const b = result?.brief;
  return (
    <div className="space-y-5">
      <SegmentedControl label="Taklif turi" value={type} onChange={setType} options={OFFER_TYPES.map((t) => ({ value: t, label: OFFER_TYPE_UZ[t] }))} className="max-w-[760px]" />
      <div className="grid items-stretch gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <Card className="flex flex-col gap-3 p-5">
            <h2 className="text-headline">1. So&apos;rovingiz</h2>
            <Textarea
              aria-label="So'rovingiz"
              rows={6}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={2000}
              placeholder="Bahor uchun milliy naqshli 5 ta ko'ylak eskizi kerak, byudjet 3 mln so'm, 2 hafta"
            />
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg"
              className="sr-only"
              aria-label="Rasm biriktirish"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                if (f.size > 6 * 1024 * 1024) return toast.error("Rasm 6 MB dan oshmasin.");
                const r = new FileReader();
                r.onload = () => setImage(String(r.result));
                r.readAsDataURL(f);
              }}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" onClick={() => fileRef.current?.click()}>
                <ImagePlus className="size-4" strokeWidth={1.75} aria-hidden /> {image ? "Rasm biriktirildi" : "Rasm biriktirish"}
              </Button>
              {speech && (
                <Button size="sm" onClick={listen}>
                  <Mic className="size-4" strokeWidth={1.75} aria-hidden /> Ovozli kiritish
                </Button>
              )}
              <Button variant="ai" className="ml-auto" onClick={makeBrief} loading={busy === "brief"} disabled={!!busy}>
                {busy !== "brief" && <Sparkles className="size-4" strokeWidth={1.75} aria-hidden />} Brief yaratish
              </Button>
            </div>
          </Card>

          {result && result.questions.length > 0 && (
            <Card className="flex flex-1 flex-col gap-4 p-5" data-testid="questions">
              <h2 className="flex items-center gap-1.5 text-headline text-ai">
                <Sparkles className="size-4" strokeWidth={1.75} aria-hidden /> AI aniqlashtiruvchi savollar
              </h2>
              {result.questions.map((q) => (
                <div key={q.id} role="group" aria-label={q.question_uz}>
                  <p className="mb-2 text-subhead font-medium">{q.question_uz}</p>
                  <div className="flex flex-wrap gap-2">
                    {q.options_uz.map((o) => (
                      <Chip key={o} selected={answered[q.id] === o} tone="ai" disabled={busy === "refine"} onClick={() => answer(q, o)}>
                        {o}
                      </Chip>
                    ))}
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <Card className={cn("flex flex-col border p-5", b ? "border-ai/40" : "border-dashed border-separator")} data-testid="brief">
            <h2 className="mb-2 flex items-center gap-1.5 text-headline text-ai">
              <Sparkles className="size-4" strokeWidth={1.75} aria-hidden /> 2. AI tayyorlagan brief
            </h2>
            {busy === "brief" ? (
              <div className="ai-shimmer h-64 rounded-[12px]" role="status" aria-label="Brief tayyorlanmoqda" />
            ) : b ? (
              <div>
                <BriefField label="Nomi">
                  <input aria-label="Taklif nomi" className={cn(inputCls, "font-semibold")} value={b.title_uz} onChange={(e) => setBrief({ title_uz: e.target.value })} />
                </BriefField>
                <BriefField label="Turi">
                  <span className="px-2 text-subhead">{OFFER_TYPE_UZ[type]}</span>
                </BriefField>
                <BriefField label="Natija">
                  <textarea aria-label="Natija" rows={2} className={cn(inputCls, "h-auto py-1")} value={b.deliverables_uz} onChange={(e) => setBrief({ deliverables_uz: e.target.value })} />
                </BriefField>
                <BriefField label="Kiyim turi">
                  <input aria-label="Kiyim turi" className={inputCls} value={b.garment_type} onChange={(e) => setBrief({ garment_type: e.target.value })} />
                </BriefField>
                <BriefField label="Mato">
                  <input
                    aria-label="Mato"
                    className={inputCls}
                    value={b.fabric.join(", ")}
                    placeholder="—"
                    onChange={(e) => setBrief({ fabric: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })}
                  />
                </BriefField>
                <BriefField label="Muddat">
                  <input aria-label="Muddat" type="date" className={inputCls} value={b.deadline ?? ""} onChange={(e) => setBrief({ deadline: e.target.value || null })} />
                </BriefField>
                <BriefField label="Byudjet">
                  <div className="flex items-center gap-2">
                    <input
                      aria-label="Byudjet (so'm)"
                      type="number"
                      min={0}
                      step={100000}
                      className={inputCls}
                      value={b.budget_uzs ?? ""}
                      placeholder="so'raladi"
                      onChange={(e) => setBrief({ budget_uzs: e.target.value ? Number(e.target.value) : null })}
                    />
                    <span className="shrink-0 text-footnote text-muted" data-testid="budget-label">{formatUzs(b.budget_uzs)}</span>
                  </div>
                </BriefField>
                <BriefField label="Joylashuv">
                  <input aria-label="Joylashuv" className={inputCls} value={b.location_uz} onChange={(e) => setBrief({ location_uz: e.target.value })} />
                </BriefField>
                <BriefField label="Uslub">
                  <div className="flex flex-wrap gap-1 px-2">
                    {result.tags_uz.style.concat(result.tags_uz.season).map((t) => (
                      <span key={t} className="rounded-full bg-black/[0.06] px-2 py-0.5 text-footnote">
                        {t}
                      </span>
                    ))}
                  </div>
                </BriefField>
                <BriefField label="Tavsif">
                  <textarea aria-label="Tavsif" rows={3} className={cn(inputCls, "h-auto py-1")} value={b.description_uz} onChange={(e) => setBrief({ description_uz: e.target.value })} />
                </BriefField>
              </div>
            ) : (
              <p className="py-10 text-center text-subhead text-muted">Chapda so&apos;rovingizni yozing va &ldquo;Brief yaratish&rdquo;ni bosing.</p>
            )}
          </Card>

          {b && type === "contest" && (
            <Card className="grid gap-3 p-5 sm:grid-cols-2">
              <h2 className="text-headline sm:col-span-2">Tanlov sozlamalari</h2>
              <div>
                <Label htmlFor="prize">Sovrin</Label>
                <Input id="prize" value={contest.prize_uz} onChange={(e) => setContest({ ...contest, prize_uz: e.target.value })} placeholder="5 mln so'm + amaliyot" />
              </div>
              <div>
                <Label htmlFor="close">Topshirish muddati</Label>
                <Input id="close" type="date" value={contest.close} onChange={(e) => setContest({ ...contest, close: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="judge">
                  Hakamlar / ommaviy ovoz: {contest.judge}% / {100 - contest.judge}%
                </Label>
                <input id="judge" type="range" min={0} max={100} step={10} value={contest.judge} onChange={(e) => setContest({ ...contest, judge: Number(e.target.value) })} className="w-full accent-ink" />
              </div>
            </Card>
          )}

          {b && (
            <Card className="flex items-center gap-3 border border-success/40 p-4" data-testid="match-preview">
              <Users className="size-5 shrink-0 text-ink" strokeWidth={1.75} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-subhead font-semibold">{matches ? `AI ${matches.count} ta mos dizayner topdi` : "Mos dizaynerlar hisoblanmoqda…"}</p>
                <p className="text-footnote text-muted">E&apos;lon qilinganda ularga bildirishnoma boradi.</p>
              </div>
              <div className="flex -space-x-2" aria-hidden>
                {matches?.designers.slice(0, 5).map((d) => (
                  <span key={d.id} className="inline-flex size-8 items-center justify-center rounded-full border-2 border-surface bg-ink text-[13px] font-semibold text-white">
                    {d.full_name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                  </span>
                ))}
              </div>
            </Card>
          )}

          {b && (
            <div className="mt-auto flex flex-wrap justify-end gap-2">
              <Button onClick={() => save(false)} loading={busy === "draft"} disabled={!!busy}>
                Qoralama
              </Button>
              <Button variant="primary" size="lg" onClick={() => save(true)} loading={busy === "publish"} disabled={!!busy}>
                Taklifni e&apos;lon qilish — bepul
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
