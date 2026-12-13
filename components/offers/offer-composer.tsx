"use client";
import { apiFetch } from "@/lib/api-client";
import { ArrowRight, Check, ImagePlus, Mic, Users } from "lucide-react";
import { useAppRouter } from "@/components/page-data";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Chip, Input, Label, SegmentedControl, Textarea } from "@/components/ui/misc";
import { AIBox, EmptyState, Face, Media, Spark } from "@/components/ui/ml";
import { toast } from "@/components/ui/toast";
import { formatUzs } from "@/lib/brief-parse";
import { postJson } from "@/lib/editor/api";
import { type Brief, type BriefQuestion, type BriefResult, OFFER_TYPE_UZ, OFFER_TYPES, type OfferType } from "@/lib/schemas/platform";
import { cn } from "@/lib/utils";

/** Live designer preview (filled by /api/offers/preview-matches in stage 3). */
export interface MatchPreview {
  count: number;
  designers: {
    id: string;
    full_name: string;
    avatar_url: string | null;
    score: number;
    handle?: string;
    city?: string | null;
    why_uz?: string | null;
    works?: { id: string; slug: string | null; title: string; cover_url: string | null }[];
  }[];
}

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  start: () => void;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
};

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
  const tile = "rounded-[12px] bg-ivory px-3 py-2.5";
  const tileInput = "mt-0.5 w-full bg-transparent text-[13.5px] font-bold text-ink outline-none placeholder:font-normal placeholder:text-grey-2";
  const requirements = b
    ? [b.deliverables_uz, b.fabric.length ? `Matolar: ${b.fabric.join(", ")}` : "Yengil, nafas oluvchi tabiiy matolar", `Joylashuv: ${b.location_uz || "kelishiladi"}`, ...Object.values(answered)].filter(Boolean)
    : [];
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[1.35fr_1fr]">
      <div className="flex min-w-0 flex-col gap-5">
        <section className="ml-card flex flex-col gap-3 p-5">
          <h2 className="sans flex items-center gap-2.5 text-[17px] font-bold">
            <span className="grid size-6 place-items-center rounded-full bg-obsidian text-[12px] text-white">1</span> G&apos;oyangizni yozing
          </h2>
          <SegmentedControl label="Taklif turi" value={type} onChange={setType} options={OFFER_TYPES.map((t) => ({ value: t, label: OFFER_TYPE_UZ[t] }))} />
          <div className="relative">
            <Textarea
              aria-label="So'rovingiz"
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={2000}
              placeholder="Yozgi mavsum uchun zamonaviy, milliy motivlardan ilhomlangan ayollar kiyimlari kapsulasi. 8–12 ta look, tabiiy matolar, byudjet 50–120 mln so'm"
              className="pb-8"
            />
            <span className="pointer-events-none absolute bottom-2.5 right-3 text-[12px] text-grey-2">{text.length} / 2000</span>
          </div>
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
          </div>
          <Button variant="primary" size="lg" className="w-full" onClick={makeBrief} loading={busy === "brief"} disabled={!!busy}>
            {busy !== "brief" && <Spark className="size-4" />} AI bilan Brief yaratish <ArrowRight className="size-4" strokeWidth={1.8} aria-hidden />
          </Button>
        </section>

        <section className={cn("ml-card flex flex-col p-5", !b && "border-dashed")} data-testid="brief">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="sans flex items-center gap-2.5 text-[17px] font-bold">
              <span className="grid size-6 place-items-center rounded-full bg-obsidian text-[12px] text-white">2</span> AI tayyorlagan brif
            </h2>
            <span className="inline-flex h-[26px] items-center gap-1.5 rounded-pill bg-violet-soft px-2.5 text-[12px] font-bold text-violet-2">
              <Spark className="size-3" /> AI brif
            </span>
          </div>
          {busy === "brief" ? (
            <div className="space-y-3" role="status" aria-label="Brief tayyorlanmoqda">
              <div className="ai-shimmer h-36 rounded-[16px]" />
              <div className="grid grid-cols-4 gap-2">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="skeleton h-14 rounded-[12px]" />
                ))}
              </div>
            </div>
          ) : b && result ? (
            <div className="rise space-y-4">
              <div className="aibox flex gap-4 p-4">
                <Media src={image ?? "/media/studio/variant1.webp"} alt="" className="hidden h-32 w-24 shrink-0 rounded-[12px] sm:block" sizes="96px" />
                <div className="min-w-0 flex-1">
                  <p className="serif text-[13px] text-grey-1">Loyiha brifi:</p>
                  <input aria-label="Taklif nomi" className="serif w-full bg-transparent text-[22px] leading-tight outline-none" value={b.title_uz} onChange={(e) => setBrief({ title_uz: e.target.value })} />
                  <textarea aria-label="Tavsif" rows={2} className="mt-1 w-full resize-none bg-transparent text-[13px] text-grey-1 outline-none" value={b.description_uz} onChange={(e) => setBrief({ description_uz: e.target.value })} />
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {["#527763", "#E8DDC8", "#B76E50", "#7654C4"].map((c) => (
                      <span key={c} className="size-5 rounded-md" style={{ background: c }} aria-hidden />
                    ))}
                    {result.tags_uz.style.concat(result.tags_uz.season).map((t) => (
                      <span key={t} className="rounded-pill bg-white/80 px-2 py-0.5 text-[12px] font-semibold">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                <label className={tile}>
                  <span className="text-[12px] text-grey-1">Kategoriya</span>
                  <input aria-label="Kiyim turi" className={tileInput} value={b.garment_type} onChange={(e) => setBrief({ garment_type: e.target.value })} />
                </label>
                <label className={tile}>
                  <span className="text-[12px] text-grey-1">Hajm</span>
                  <textarea aria-label="Natija" rows={1} className={cn(tileInput, "resize-none")} value={b.deliverables_uz} onChange={(e) => setBrief({ deliverables_uz: e.target.value })} />
                </label>
                <label className={tile}>
                  <span className="text-[12px] text-grey-1">Byudjet</span>
                  <input aria-label="Byudjet (so'm)" type="number" min={0} step={100000} className={tileInput} value={b.budget_uzs ?? ""} placeholder="so'raladi" onChange={(e) => setBrief({ budget_uzs: e.target.value ? Number(e.target.value) : null })} />
                  <span className="block text-[11.5px] text-grey-1" data-testid="budget-label">
                    {formatUzs(b.budget_uzs)}
                  </span>
                </label>
                <label className={tile}>
                  <span className="text-[12px] text-grey-1">Muddat</span>
                  <input aria-label="Muddat" type="date" className={tileInput} value={b.deadline ?? ""} onChange={(e) => setBrief({ deadline: e.target.value || null })} />
                </label>
                <label className={cn(tile, "col-span-2")}>
                  <span className="text-[12px] text-grey-1">Mato</span>
                  <input aria-label="Mato" className={tileInput} value={b.fabric.join(", ")} placeholder="—" onChange={(e) => setBrief({ fabric: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} />
                </label>
                <label className={cn(tile, "col-span-2")}>
                  <span className="text-[12px] text-grey-1">Joylashuv · {OFFER_TYPE_UZ[type]}</span>
                  <input aria-label="Joylashuv" className={tileInput} value={b.location_uz} onChange={(e) => setBrief({ location_uz: e.target.value })} />
                </label>
              </div>
              <div>
                <p className="eyebrow">Asosiy talablar</p>
                <ul className="mt-2 space-y-1.5">
                  {requirements.map((r) => (
                    <li key={r} className="flex items-start gap-2 text-[13.5px]">
                      <Check className="mt-0.5 size-4 shrink-0 text-sage" strokeWidth={2} aria-hidden /> {r}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-violet-soft text-violet">
                <Spark className="size-5" />
              </span>
              <p className="serif text-[20px]">Brif shu yerda paydo bo&apos;ladi</p>
              <p className="max-w-[360px] text-[13px] text-grey-1">G&apos;oyangizni oddiy so&apos;z bilan yozing — AI uni kategoriya, byudjet va muddatli professional brifga aylantiradi.</p>
            </div>
          )}
        </section>

        {result && result.questions.length > 0 && (
          <AIBox title="AI aniqlashtiruvchi savollar" data-testid="questions">
            <div className="mt-3 space-y-4">
              {result.questions.map((q) => (
                <div key={q.id} role="group" aria-label={q.question_uz}>
                  <p className="mb-2 text-[13.5px] font-semibold">{q.question_uz}</p>
                  <div className="flex flex-wrap gap-2">
                    {q.options_uz.map((o) => (
                      <Chip key={o} selected={answered[q.id] === o} tone="ai" disabled={busy === "refine"} onClick={() => answer(q, o)}>
                        {o}
                      </Chip>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </AIBox>
        )}

        {b && type === "contest" && (
          <section className="ml-card grid gap-3 p-5 sm:grid-cols-2">
            <h2 className="sans text-[16px] font-bold sm:col-span-2">Tanlov sozlamalari</h2>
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
              <input id="judge" type="range" min={0} max={100} step={10} value={contest.judge} onChange={(e) => setContest({ ...contest, judge: Number(e.target.value) })} className="w-full accent-violet" />
            </div>
          </section>
        )}
      </div>

      <section className="ml-card flex flex-col gap-4 p-5 xl:sticky xl:top-5" aria-labelledby="mos-h">
        <div>
          <h2 id="mos-h" className="sans flex items-center gap-2.5 text-[17px] font-bold">
            <span className="grid size-6 place-items-center rounded-full bg-obsidian text-[12px] text-white">3</span> Sizga mos dizaynerlar
          </h2>
          <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-grey-1">
            <Spark className="size-3.5 text-violet" /> AI brifingiz asosida tanlandi · &ldquo;nega mos&rdquo; bilan
          </p>
        </div>
        {b ? (
          <>
            <div className="aibox flex items-center gap-3 p-3.5" data-testid="match-preview">
              <Users className="size-5 shrink-0 text-violet" strokeWidth={1.75} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-bold">{matches ? `AI ${matches.count} ta mos dizayner topdi` : "Mos dizaynerlar hisoblanmoqda…"}</p>
                <p className="text-[12px] text-grey-1">E&apos;lon qilinganda ularga bildirishnoma boradi.</p>
              </div>
            </div>
            {matches ? (
              <ul className="stagger flex flex-col gap-3">
                {matches.designers.slice(0, 3).map((d) => (
                  <li key={d.id} className="ml-card lift p-3.5">
                    <div className="flex items-center gap-3">
                      <Face name={d.full_name} src={d.avatar_url} size={44} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-bold">{d.full_name}</p>
                        <p className="truncate text-[12px] text-grey-1">{d.city ?? "O'zbekiston"}</p>
                        <span className="mt-1 inline-flex rounded-pill bg-violet-soft px-2 text-[12px] font-bold text-violet-2">{d.score}% mos</span>
                      </div>
                      {d.handle && (
                        <a href={`/d/${d.handle}`} target="_blank" rel="noopener" className="btn-violet btn-lift rounded-[10px] bg-violet px-3 py-1.5 text-[12.5px] font-bold text-white">
                          Profil
                        </a>
                      )}
                    </div>
                    {d.works && d.works.length > 0 && (
                      <div className="mt-3 grid grid-cols-3 gap-1.5">
                        {d.works.map((w) => (
                          <Media key={w.id} src={w.cover_url} alt={w.title} className="h-16 rounded-[8px]" sizes="120px" />
                        ))}
                      </div>
                    )}
                    <p className="mt-2 text-[12px] text-violet-2">✳ Nega mos: {d.why_uz ?? "uslubi va ishlari brifdagi teglar bilan mos keladi"}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="skeleton h-32 rounded-[16px]" />
                ))}
              </div>
            )}
            <div className="grid grid-cols-[1fr_1.7fr] gap-2">
              <Button size="lg" onClick={() => save(false)} loading={busy === "draft"} disabled={!!busy}>
                Qoralama
              </Button>
              <Button variant="primary" size="lg" onClick={() => save(true)} loading={busy === "publish"} disabled={!!busy}>
                Taklifni e&apos;lon qilish — bepul
              </Button>
            </div>
          </>
        ) : (
          <EmptyState title="Dizaynerlar shu yerda" text="Brif tayyor bo'lgach, AI eng mos dizaynerlarni mini-portfolio va sababi bilan ko'rsatadi." image="/media/hero/taklif.webp" className="border-dashed" />
        )}
      </section>
    </div>
  );
}
