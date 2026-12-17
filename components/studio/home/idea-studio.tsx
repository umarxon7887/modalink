"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Bookmark, Check, ChevronDown, Dices, Heart, Layers,
  LoaderCircle, Maximize2, Palette, PenLine, Plus, Shirt, SlidersHorizontal, Upload, X,
} from "lucide-react";
import { WorkCard } from "@/components/work-card";
import type { PageDataOf } from "@/lib/page-data/loaders";
import { PageData } from "@/components/page-data";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger, DialogClose } from "@/components/ui/dialog";
import { Media, Spark } from "@/components/ui/ml";
import { toast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api-client";
import { patchWork, postJson } from "@/lib/editor/api";
import { garmentSvg, type GarmentType } from "@/lib/demo-art/garment";
import { categories, palettes, type Idea } from "@/lib/ideas";
import type { WorkCardDTO, WorkDetailDTO, VersionDTO } from "@/lib/data/types";
import { promptCopy, toggleAttachment, NO_IMAGE_HINT, type AttachedRef, type Attachment } from "@/lib/studio/attachments";
import { studioHref } from "@/lib/studio/doc";
import { cn } from "@/lib/utils";

/* One icon language for the whole page: lucide, 1.75 stroke, AI actions marked with the Andoza spark. */
const SW = 1.75;

const silhouettes: Record<string, GarmentType> = {
  "Ko'ylak": "dress", Kostyum: "jacket", Kurtka: "jacket", Shim: "pants", Bluzka: "blouse", Yubka: "skirt", Chopon: "chopon",
};

const garmentIcons = Object.fromEntries(Object.entries(silhouettes).map(([name, garment]) => {
  const svg = garmentSvg({ garment, colors: [], pockets: name === "Kurtka" }, "sketch")
    .replace('fill="#FFFFFF"', 'fill="transparent"')
    .replaceAll('stroke-width="4"', 'stroke-width="18"')
    .replaceAll('stroke-width="2.2"', 'stroke-width="13"');
  return [name, `url("data:image/svg+xml,${encodeURIComponent(svg)}")`];
}));

const inspirations = [
  { title: "Ipak nafasi", kind: "Ko'ylak", image: "d15-1", colors: ["#f4e3c6", "#cfa571", "#ab6656"], prompt: "Fil suyagi rangidagi uzun ipak ko'ylak. Keng etak, nozik oltin kashtalar va yengil shoyi yenglar." },
  { title: "Shahar ritmi", kind: "Kurtka", image: "d03-3", colors: ["#78825b", "#76383b", "#ddbe94"], prompt: "Kuzgi streetwear kurtka, keng cho'ntaklar va geometrik adras naqshi. Zaytun va anor ranglarini uyg'unlashtiring." },
  { title: "Sokin ranglar", kind: "Kostyum", image: "d12-2", colors: ["#626a4d", "#ae9977", "#e9dfc9"], prompt: "Zaytun rangli klassik kostyum. Beli toraytirilgan pidjak, keng shim va yoqada nozik milliy naqsh." },
  { title: "Milliy meros", kind: "Chopon", image: "d19-1", colors: ["#49243c", "#ac6d3f", "#efd0a2"], prompt: "To'q binafsha uzun chopon, oltin kashtali hoshiya, belbog' va keng yenglar." },
  { title: "Atlas jilosi", kind: "Ko'ylak", image: "d01-1", colors: ["#974937", "#dfbd87", "#583641"], prompt: "Atlas matosidan belbog'li yozgi ko'ylak. Anor va qum rangidagi yirik ikat naqshlari." },
  { title: "Erkin uslub", kind: "Kurtka", image: "d14-1", colors: ["#263348", "#a45d41", "#debb8c"], prompt: "To'q ko'k keng jinsi shimga mos kalta adras kurtka. Asimmetrik bichim va erkin yenglar." },
  { title: "Bahor nafasi", kind: "Bluzka", image: "d21-3", colors: ["#e5d6bc", "#b79453", "#875342"], prompt: "Bahor uchun qaymoqrang bluzka. Yengsiz bichim, yelkada nozik zar ipli gul naqshlari." },
  { title: "Kuz ohangi", kind: "Kostyum", image: "d12-1", colors: ["#893d2d", "#ce9168", "#574036"], prompt: "G'isht rangli kuzgi kostyum. Uzun pidjak, tekis shim va belbog'da ikat naqshi." },
];
const suggestions = [
  "Atlasdan yozgi libos, yirik ikat naqshi",
  "Erkaklar uchun zamonaviy qisqa chopon",
  "Streetwear kurtka, adras cho'ntaklar",
  "Minimalist ofis kostyumi, zaytun rang",
  "Bolalar uchun bayramona ko'ylak",
];
const quickEdits = ["Yenglarini uzunroq qil", "Naqshlarni kamaytir", "Zumrad rangga o'zgartir", "Qishki variantini yarat", "Belbog' qo'sh"];
const sampleCount = 4;
const inlineCats = [
  { label: "Kiyim turi", icon: Shirt },
  { label: "Mato", icon: Layers },
] as const;

const chip = (on: boolean) => cn("rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors",
  on ? "border-violet-line bg-violet-soft text-violet-2" : "border-line bg-white hover:border-violet-line");
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const workUrl = (id: string) => "/studio/goya?work=" + id;
const errorText = (e: unknown) => e instanceof Error ? e.message : "Qayta urinib ko'ring.";

type Result = { work: WorkDetailDTO; warning_uz?: string };
type Concept = VersionDTO & { params: { idea: Idea } };

export function IdeaStudio() {
  return (
    <PageData name="ideas">
      {({ demo, drafts, detail }) => detail
        ? <Workspace key={detail.id} initial={detail} demo={demo} drafts={drafts} />
        : <Home drafts={drafts} />}
    </PageData>
  );
}

/* ───────────────────────── Home: prompt-first ───────────────────────── */

function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [open, close]);
  return ref;
}

/** Inline option chip inside the prompt box: shows the choice, opens a small menu. */
function ChipMenu({ label, value, icon, open, onOpen, children }: {
  label: string; value?: ReactNode; icon: ReactNode; open: boolean; onOpen: (open: boolean) => void; children: ReactNode;
}) {
  const ref = useOutside(open, () => onOpen(false));
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => onOpen(!open)}
        className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[12.5px] font-semibold transition-colors",
          value ? "border-violet-line bg-violet-soft text-violet-2" : "border-line bg-white text-ink hover:border-line-2 hover:bg-ivory")}>
        <span className={cn("grid place-items-center [&_svg]:size-4", value ? "text-violet" : "text-grey-1")}>{icon}</span>
        {value ?? label}
        <ChevronDown aria-hidden strokeWidth={SW} className={cn("size-3.5 opacity-60 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div role="menu" aria-label={label} className="rise absolute bottom-[calc(100%+8px)] left-0 z-30 w-max max-w-[320px] rounded-[16px] border border-line bg-white p-2 shadow-pop sm:bottom-auto sm:top-[calc(100%+8px)]">
          <p className="px-2 pb-1.5 pt-1 text-[11px] font-bold tracking-[0.12em] text-grey-2 uppercase">{label}</p>
          {children}
        </div>
      )}
    </div>
  );
}

function Home({ drafts }: Pick<PageDataOf<"ideas">, "drafts">) {
  const [tab, setTab] = useState<"inspiration" | "saved" | "works">("inspiration");
  const [sampleStart, setSampleStart] = useState(0);
  const [prompt, setPrompt] = useState("");
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [color, setColor] = useState("");
  const [menu, setMenu] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attached, setAttached] = useState<Attachment[]>([]);
  const copy = promptCopy(attached.length);
  const toggleAttach = (item: Attachment) => {
    const next = toggleAttachment(attached, item);
    setAttached(next.list);
    if (next.error) toast.info(next.error);
    else if (next.list.length > attached.length) document.getElementById("idea")?.focus();
  };
  const router = useRouter();
  const qc = useQueryClient();
  const brief = [
    prompt.trim(),
    ...categories.flatMap(({ label }) => choices[label] ? [label + " — " + choices[label]] : []),
    color && "Palitra — " + color + " " + palettes.find(p => p.name === color)?.colors.join(" "),
  ].filter(Boolean).join("\n");
  const extra = categories.filter(c => !inlineCats.some(i => i.label === c.label) && choices[c.label]);
  const setChoice = (label: string, value: string) => { setChoices({ ...choices, [label]: choices[label] === value ? "" : value }); setError(""); };
  const toggleMenu = (id: string) => (open: boolean) => setMenu(open ? id : "");

  function surprise() {
    setChoices(Object.fromEntries(categories.map(c => [c.label, pick(c.options)])));
    setColor(pick(palettes).name);
    setError("");
  }

  async function generate() {
    if (!brief) return setError(attached.length ? "Biriktirilgan ishga qanday o'zgartirish kiritishni yozing." : "G'oyangizni yozing, biror variantni tanlang yoki “Meni hayratlantir”ni bosing.");
    setBusy(true);
    setError("");
    try {
      const { work, warning_uz } = await postJson<Result>("/api/ai/ideas", { brief, ...(attached.length ? { attach: attached.map(a => ({ workId: a.id })) } : {}) });
      if (warning_uz) toast.info(warning_uz);
      void qc.invalidateQueries({ queryKey: ["page", "header"] });
      void qc.invalidateQueries({ queryKey: ["page", "studio"] });
      router.push(workUrl(work.id));
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  const palette = palettes.find(p => p.name === color);

  return (
    <div className="page-rise relative -mx-4 -mt-2 flex flex-1 flex-col md:-mx-7 xl:-mx-9">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-28 bottom-0 -z-10 overflow-hidden">
        <AuroraBackground />
        <div className="absolute inset-0 opacity-50 [background-image:radial-gradient(#d8d0c4_0.6px,transparent_0.6px)] [background-size:18px_18px] [mask-image:linear-gradient(#000,transparent_55%)]" />
      </div>

      <section className="mx-auto w-full max-w-[860px] px-4 pt-6 text-center md:pt-12">
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/90 py-1 pl-1 pr-3.5 text-[12.5px] font-semibold text-grey-1 shadow-[0_2px_10px_-4px_rgb(23_23_23/0.1)]">
          <span className="inline-flex items-center gap-1 rounded-full bg-violet-soft px-2 py-0.5 text-[11px] font-extrabold text-violet-2"><Spark spin={false} className="size-3" strokeWidth={2.6} />AI dizayner</span>
          Bir so‘rov — uchta tayyor yo‘nalish
        </span>
        <h1 className="mb-3 mt-5 text-[clamp(36px,5.2vw,64px)] leading-[1.05] tracking-[-0.02em]">Bugun nima <em>yaratamiz?</em></h1>
        <p className="mx-auto max-w-[560px] text-[16px] leading-relaxed text-grey-1">G‘oyangizni oddiy so‘z bilan yozing. AI uni mato, rang va bichimi bilan tayyor kiyim g‘oyasiga aylantiradi.</p>

        <fieldset disabled={busy} className={cn(
          "relative mt-7 min-w-0 rounded-[20px] border border-white bg-white p-2.5 text-left shadow-[0_1px_0_var(--color-line),0_24px_60px_-24px_rgb(63_42_107/0.33),0_6px_18px_-8px_rgb(0_0_0/0.1)] transition-shadow sm:p-3",
          "focus-within:border-violet-line focus-within:shadow-[0_0_0_4px_var(--color-violet-soft),0_24px_60px_-24px_rgb(63_42_107/0.4)]",
          busy && "animate-[glow_2s_ease-in-out_infinite]")}>
          {attached.length > 0 && (
            <ul aria-label="Biriktirilgan ishlar" className="mb-1.5 flex flex-wrap gap-1.5 px-1 pt-0.5">
              {attached.map(a => (
                <li key={a.id} className="inline-flex max-w-[240px] items-center gap-2 rounded-[12px] border border-terracotta/40 bg-terracotta-soft py-1 pl-1 pr-1.5 text-[12.5px] font-semibold text-ink">
                  {a.image_url && <Media src={a.image_url} alt="" className="size-8 shrink-0 rounded-[8px]" sizes="32px" />}
                  <span className="truncate">{a.title}</span>
                  <button type="button" onClick={() => toggleAttach(a)} aria-label={a.title + " biriktirmasini olib tashlash"} className="grid size-6 shrink-0 place-items-center rounded-full text-grey-1 hover:bg-white hover:text-ink">
                    <X aria-hidden strokeWidth={SW} className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <textarea id="idea" aria-label="G'oyangiz" maxLength={800} rows={2} value={prompt}
            onChange={e => { setPrompt(e.target.value); setError(""); }}
            onKeyDown={e => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.nativeEvent.isComposing) { e.preventDefault(); void generate(); }
            }}
            className="block max-h-44 min-h-[56px] w-full resize-none px-1.5 py-1 text-[16px] leading-[1.55] [field-sizing:content] focus-visible:outline-none! placeholder:text-grey-2"
            placeholder={copy.placeholder} />

          {extra.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5 px-1">
              {extra.map(({ label }) => (
                <button key={label} type="button" aria-label={choices[label] + " tanlovini olib tashlash"} onClick={() => setChoice(label, choices[label])}
                  className="inline-flex items-center gap-1 rounded-full bg-violet-soft px-2.5 py-1 text-xs font-semibold text-violet-2 hover:bg-violet-line">
                  {choices[label]}<X aria-hidden strokeWidth={SW} className="size-3.5" />
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <Dialog>
              <DialogTrigger aria-label="Barcha sozlamalar" title="Barcha sozlamalar"
                className="inline-flex size-8 items-center justify-center rounded-full border border-line bg-white text-grey-1 hover:bg-ivory hover:text-ink">
                <SlidersHorizontal aria-hidden strokeWidth={SW} className="size-4" />
              </DialogTrigger>
              <SettingsDialog choices={choices} setChoice={setChoice} color={color} setColor={setColor} clear={() => { setChoices({}); setColor(""); }} />
            </Dialog>
            {inlineCats.map(({ label, icon: Icon }) => {
              const options = categories.find(c => c.label === label)?.options ?? [];
              return (
                <ChipMenu key={label} label={label} value={choices[label] || undefined} icon={<Icon aria-hidden strokeWidth={SW} />}
                  open={menu === label} onOpen={toggleMenu(label)}>
                  <div className={label === "Kiyim turi" ? "grid w-[300px] grid-cols-4 gap-1.5" : "flex w-[260px] flex-wrap gap-1.5"}>
                    {options.map(option => (
                      <button key={option} type="button" role="menuitemradio" aria-checked={choices[label] === option}
                        onClick={() => { setChoice(label, option); setMenu(""); }}
                        className={cn(chip(choices[label] === option), garmentIcons[option] && "rounded-xl px-1 pb-1.5 pt-0 text-[11.5px]")}>
                        {garmentIcons[option] && <span aria-hidden className="block h-12 bg-contain bg-center bg-no-repeat" style={{ backgroundImage: garmentIcons[option] }} />}
                        {option}
                      </button>
                    ))}
                  </div>
                </ChipMenu>
              );
            })}
            <ChipMenu label="Palitra" value={palette ? <span className="inline-flex items-center gap-1.5"><Swatches colors={palette.colors} />{palette.name}</span> : undefined}
              icon={<Palette aria-hidden strokeWidth={SW} />} open={menu === "Palitra"} onOpen={toggleMenu("Palitra")}>
              <div className="grid w-[300px] grid-cols-3 gap-1.5">
                {palettes.map(({ name, colors }) => (
                  <button key={name} type="button" role="menuitemradio" aria-checked={color === name} onClick={() => { setColor(name === color ? "" : name); setMenu(""); }}
                    className={cn("rounded-xl border p-1.5 text-left text-[11.5px] font-semibold", name === color ? "border-violet bg-violet-soft" : "border-line hover:border-violet-line")}>
                    <span className="mb-1 flex h-6 overflow-hidden rounded-md">{colors.map(c => <span key={c} className="flex-1" style={{ background: c }} />)}</span>
                    {name}
                  </button>
                ))}
              </div>
            </ChipMenu>
            <button type="button" onClick={surprise} aria-label="Meni hayratlantir" title="Meni hayratlantir"
              className="inline-flex h-8 items-center gap-1.5 rounded-full px-2 text-[12.5px] font-bold text-violet-2 transition-colors hover:bg-violet-soft">
              <Dices aria-hidden strokeWidth={SW} className="size-4" /><span className="hidden sm:inline">Meni hayratlantir</span>
            </button>
            <span className="ml-auto hidden text-[11.5px] font-semibold text-grey-1 md:inline">Ctrl ↵</span>
            <button type="button" onClick={generate} aria-label="G'oya yaratish · 3 render" title="G‘oya yaratish (Ctrl + Enter) · 3 render"
              className="ml-auto inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-violet text-white shadow-[0_8px_18px_-6px_rgb(118_84_196/0.67)] transition hover:bg-violet-2 disabled:cursor-wait md:ml-1">
              {busy ? <LoaderCircle aria-hidden strokeWidth={2} className="size-5 animate-spin" /> : <ArrowUp aria-hidden strokeWidth={2.2} className="size-5" />}
            </button>
          </div>
          {error && <p role="alert" className="px-2 pt-3 text-[13px] text-danger-text">{error}</p>}
        </fieldset>
        <p role="status" className="mt-3 text-[12.5px] font-medium text-grey-1">
          {busy ? <span className="inline-flex items-center gap-1.5 text-violet-2"><Spark className="size-3.5" />{attached.length ? "Ishingiz asosida variantlar tayyorlanmoqda…" : "Uchta g‘oya tayyorlanmoqda…"}</span> : copy.hint}
        </p>

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {suggestions.map(text => (
            <button key={text} type="button" disabled={busy} onClick={() => { setPrompt(text); setError(""); document.getElementById("idea")?.focus(); }}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/75 px-3 py-1.5 text-[13px] font-medium text-grey-1 backdrop-blur transition-colors hover:border-violet-line hover:text-ink">
              <ArrowUpRight aria-hidden strokeWidth={SW} className="size-3.5 text-terracotta" />{text}
            </button>
          ))}
        </div>
      </section>

      <section aria-label="Ilhom va saqlanganlar" className="@container mx-4 mt-12 rounded-[22px] border border-line bg-white p-4 shadow-[0_-10px_40px_-24px_rgb(23_23_23/0.2)] sm:p-5 md:mx-7 xl:mx-9">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div role="group" aria-label="Bo‘lim tanlash" className="inline-flex max-w-full overflow-x-auto rounded-full bg-ivory-2 p-1">
            {([["inspiration", "Ilhom uchun"], ["saved", `Saqlangan g‘oyalar · ${drafts.length}`], ["works", "Mening ishlarim"]] as const).map(([id, label]) => (
              <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}
                className={cn("whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors",
                  tab === id ? "bg-white text-ink shadow-[0_0_0_1.5px_rgb(23_23_23/0.45)]" : "text-grey-1 hover:text-ink")}>
                {label}
              </button>
            ))}
          </div>
          {tab === "inspiration" && (
            <div className="ml-auto flex items-center gap-2">
              <span aria-live="polite" className="text-xs font-semibold tabular-nums text-grey-2">{sampleStart / sampleCount + 1} / {inspirations.length / sampleCount}</span>
              {[-1, 1].map(direction => (
                <button key={direction} type="button" aria-label={direction < 0 ? "Oldingi namunalar" : "Keyingi namunalar"}
                  onClick={() => setSampleStart(start => (start + direction * sampleCount + inspirations.length) % inspirations.length)}
                  className="grid size-9 place-items-center rounded-full border border-line transition-colors hover:bg-ivory">
                  {direction < 0 ? <ArrowLeft aria-hidden strokeWidth={SW} className="size-4" /> : <ArrowRight aria-hidden strokeWidth={SW} className="size-4" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {tab === "inspiration" && (
          <div className="grid grid-cols-2 gap-3 @min-[660px]:grid-cols-4 @min-[660px]:gap-4">
            {inspirations.slice(sampleStart, sampleStart + sampleCount).map(({ image, title, kind, colors, prompt: example }) => (
              <button key={title} type="button" disabled={busy} aria-pressed={prompt === example} className="group relative min-w-0 text-left focus-visible:outline-violet"
                onClick={() => { setPrompt(example); setChoices({}); setColor(""); setError(""); document.getElementById("idea")?.focus(); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                <Media src={`/media/works/${image}.webp`} alt="" sizes="(min-width: 960px) 22vw, 45vw" position="50% 18%"
                  className="aspect-[4/3] rounded-[14px] group-aria-pressed:ring-2 group-aria-pressed:ring-violet group-aria-pressed:ring-offset-2"
                  imgClassName="motion-safe:transition-transform motion-safe:duration-500 group-hover:scale-105" />
                <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold">{kind}</span>
                <span className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-white/90 transition-colors group-hover:bg-white group-aria-pressed:bg-violet group-aria-pressed:text-white">
                  {prompt === example ? <Check aria-hidden strokeWidth={2.2} className="size-3.5" /> : <ArrowUpRight aria-hidden strokeWidth={SW} className="size-3.5" />}
                </span>
                <span className="mt-2 flex items-center justify-between gap-2">
                  <span className="serif truncate text-[15px] @min-[960px]:text-[17px]">{title}</span>
                  <Swatches colors={colors} />
                </span>
              </button>
            ))}
          </div>
        )}
        {(tab === "saved" || tab === "works") && (
          <PageData name="studio">
            {({ works }) => {
              const byId = new Map(works.map(w => [w.id, w]));
              const list = tab === "saved"
                ? drafts.map(d => ({ work: byId.get(d.id) ?? null, id: d.id, title: d.title, kind: "idea" as const, href: workUrl(d.id) }))
                : works.filter(w => !drafts.some(d => d.id === w.id)).map(w => ({ work: w, id: w.id, title: w.title, kind: "work" as const, href: studioHref(w) }));
              if (!list.length) return <p className="py-8 text-center text-sm text-grey-1">{tab === "saved" ? "Yaratgan g‘oyalaringiz shu yerda saqlanadi." : "Hozircha ishlaringiz yo‘q."}</p>;
              return (
                <>
                  <p className="mb-3 text-[12.5px] text-grey-1">Ishni bosing — u yuqoridagi so‘rovga biriktiriladi (3 tagacha). AI shu ishni o‘zgartiradi.</p>
                  <ul aria-label={tab === "saved" ? "Saqlangan g‘oyalar" : "Mening ishlarim"} className="grid max-h-[420px] grid-cols-2 gap-3 overflow-y-auto p-0.5 @min-[660px]:grid-cols-4">
                    {list.map(item => (
                      <AttachCard key={item.id} {...item} disabled={busy}
                        on={attached.some(a => a.id === item.id)}
                        onToggle={() => toggleAttach({ id: item.id, title: item.title, image_url: item.work?.cover_url ?? null, kind: item.kind })} />
                    ))}
                  </ul>
                </>
              );
            }}
          </PageData>
        )}
      </section>
    </div>
  );
}

/** A work (or saved idea) in the goya home: click attaches it to the prompt; the corner arrow opens it. */
function AttachCard({ work, title, href, on, onToggle, disabled }: {
  work: WorkCardDTO | null; id: string; title: string; kind: "work" | "idea"; href: string; on: boolean; onToggle: () => void; disabled: boolean;
}) {
  const image = work?.cover_url ?? null;
  return (
    <li className="relative min-w-0">
      <button type="button" disabled={disabled || !image} aria-pressed={on} onClick={onToggle}
        title={image ? (on ? "Biriktirmani olib tashlash" : "So‘rovga biriktirish") : NO_IMAGE_HINT}
        aria-label={image ? title + (on ? " — biriktirilgan" : " — biriktirish") : title + " — rasm yo'q. " + NO_IMAGE_HINT}
        className={cn("group block w-full rounded-[14px] p-1.5 text-left transition-colors disabled:cursor-not-allowed",
          on ? "bg-terracotta-soft shadow-[0_0_0_1.5px_var(--color-terracotta)]" : "shadow-[0_0_0_1px_var(--color-line)] hover:bg-ivory")}>
        {image
          ? <Media src={image} alt="" className="aspect-[4/3] rounded-[10px]" sizes="(min-width: 960px) 20vw, 45vw" />
          : <span className="grid aspect-[4/3] place-items-center rounded-[10px] bg-ivory-2 text-[12.5px] font-semibold text-grey-1">Rasm yo‘q</span>}
        <span className="mt-1.5 flex items-center gap-1.5 px-1 pb-0.5">
          {on && <Check aria-hidden strokeWidth={2.4} className="size-3.5 shrink-0 text-terracotta-2" />}
          <span className="truncate text-[13px] font-semibold">{title}</span>
        </span>
      </button>
      <Link href={href} aria-label={title + " — studioda ochish"} title="Studioda ochish"
        className="absolute right-3 top-3 grid size-8 place-items-center rounded-full bg-white/95 text-ink shadow-sm hover:bg-white">
        <ArrowUpRight aria-hidden strokeWidth={SW} className="size-4" />
      </Link>
    </li>
  );
}

/** Calm, slowly drifting colour fields behind the prompt (violet, silk, sage, terracotta). Still under reduced motion. */
const auroraBlobs = [
  { color: "#d8c4fa", size: 620, left: "34%", top: "-14%", x: [0, 90, -60, 0], y: [0, 50, 20, 0], d: 26 },
  { color: "#f3d2be", size: 520, left: "-6%", top: "18%", x: [0, 70, 30, 0], y: [0, -40, 50, 0], d: 32 },
  { color: "#cde3d5", size: 560, left: "66%", top: "12%", x: [0, -80, -20, 0], y: [0, 60, -30, 0], d: 29 },
  { color: "#ecd2ef", size: 440, left: "44%", top: "36%", x: [0, -60, 70, 0], y: [0, -30, 20, 0], d: 36 },
];

function AuroraBackground() {
  const still = useReducedMotion();
  return (
    <div className="absolute inset-0">
      {auroraBlobs.map(({ color, size, left, top, x, y, d }) => (
        <motion.div key={color} className="absolute rounded-full blur-[56px] will-change-transform"
          style={{ width: size, height: size * 0.62, left, top, background: `radial-gradient(closest-side, ${color}, transparent)` }}
          animate={still ? undefined : { x, y, scale: [1, 1.08, 0.96, 1] }}
          transition={{ duration: d, repeat: Infinity, ease: "easeInOut" }} />
      ))}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-ivory" />
    </div>
  );
}

function Swatches({ colors, className }: { colors: string[]; className?: string }) {
  return (
    <span aria-hidden className={cn("flex -space-x-1", className)}>
      {colors.map(c => <span key={c} className="size-3.5 rounded-full border-[1.5px] border-white shadow-[0_0_0_1px_rgb(0_0_0/0.06)]" style={{ backgroundColor: c }} />)}
    </span>
  );
}

function SettingsDialog({ choices, setChoice, color, setColor, clear }: {
  choices: Record<string, string>; setChoice: (label: string, value: string) => void; color: string; setColor: (v: string) => void; clear: () => void;
}) {
  return (
    <DialogContent title="Dizayn sozlamalari" description="Barcha tanlovlar ixtiyoriy" className="w-[min(700px,calc(100vw-24px))] p-4 sm:p-6">
      <div className="space-y-4">
        {categories.map(({ label, options }) => (
          <fieldset key={label}>
            <legend className="mb-2 font-bold">{label}</legend>
            <div className={label === "Kiyim turi" ? "grid grid-cols-4 gap-2 sm:grid-cols-7" : "flex flex-wrap gap-2"}>
              {options.map(option => (
                <button key={option} type="button" aria-pressed={choices[label] === option}
                  className={cn(chip(choices[label] === option), garmentIcons[option] && "rounded-xl px-0 pt-0 text-xs")}
                  onClick={() => setChoice(label, option)}>
                  {garmentIcons[option] && <span aria-hidden className="block h-14 bg-contain bg-center bg-no-repeat" style={{ backgroundImage: garmentIcons[option] }} />}
                  {option}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
        <fieldset>
          <legend className="mb-2 font-bold">Ranglar</legend>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {palettes.map(({ name, colors }) => (
              <button key={name} type="button" aria-pressed={color === name} onClick={() => setColor(name === color ? "" : name)}
                className={cn("rounded-xl border p-1.5 text-[11px] font-semibold", name === color ? "border-violet bg-violet-soft" : "border-line hover:border-violet")}>
                <span className="mb-1 flex h-7 overflow-hidden rounded-md">{colors.map(c => <span key={c} className="flex-1" style={{ background: c }} />)}</span>
                {name}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="sticky -bottom-4 mt-4 flex items-center justify-between gap-2 border-t border-line bg-white py-3 sm:-bottom-6">
        <button type="button" className="text-xs font-bold text-violet-2" onClick={clear}>Tanlovlarni tozalash</button>
        <DialogClose className="rounded-full bg-violet px-5 py-2.5 font-bold text-white hover:bg-violet-2">Tayyor</DialogClose>
      </div>
    </DialogContent>
  );
}

/* ───────────────────────── Workspace: chat + canvas ───────────────────────── */

/** "Kiyim turi — Ko'ylak" lines of a brief become chips; the rest stays as the message. */
function splitBrief(text: string | null) {
  const lines = (text ?? "").split("\n").map(l => l.trim()).filter(Boolean);
  const tags = lines.filter(l => l.includes(" — ")).map(l => {
    const value = l.split(" — ")[1] ?? "";
    return l.startsWith("Palitra") ? value.split(" ")[0] + " palitra" : value;
  });
  return { text: lines.filter(l => !l.includes(" — ")).join("\n"), tags };
}

function Workspace({ initial, demo, drafts }: { initial: WorkDetailDTO; demo: boolean; drafts: PageDataOf<"ideas">["drafts"] }) {
  const [work, setWork] = useState(initial);
  const [selectedId, select] = useState(initial.current_version_id);
  const [preview, setPreview] = useState<Concept | null>(null);
  const [instruction, setInstruction] = useState("");
  const [pending, setPending] = useState("");
  const [busy, setBusy] = useState("");
  const [favorites, setFavorites] = useState(false);
  const router = useRouter();
  const qc = useQueryClient();
  const endRef = useRef<HTMLDivElement>(null);
  const versions = work.versions.filter((v): v is Concept => !!v.params?.idea);
  const roots = versions.filter(v => !v.parent_id);
  const edits = versions.filter(v => v.parent_id);
  const label = (v: Concept) => v.parent_id ? `v${edits.indexOf(v) + 2}` : String.fromCharCode(65 + roots.indexOf(v));
  const selected = versions.find(v => v.id === selectedId) ?? versions[0];
  const ordered = [...edits].reverse().concat(roots);
  const visible = favorites ? ordered.filter(v => v.is_starred) : ordered;
  const starred = versions.filter(v => v.is_starred).length;
  const chain: Concept[] = [];
  for (let v: Concept | undefined = selected; v; ) {
    chain.unshift(v);
    const parent: string | null = v.parent_id;
    v = versions.find(item => item.id === parent);
  }

  useEffect(() => { endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [selected?.id, pending]);

  const refs = (selected?.params.attached as AttachedRef[] | undefined) ?? [];

  /** "Ishga saqlash": the variant becomes a new version of the attached work (first one). */
  function adopt(v: Concept, ref = refs[0]) {
    if (!ref) return;
    return run("adopt", async () => {
      await postJson("/api/works/" + ref.work_id + "/adopt", { version_id: v.id });
      toast.success(`“${ref.title}” ishiga yangi versiya sifatida saqlandi`);
    });
  }

  async function run(action: string, fn: () => Promise<void>) {
    if (busy) return false;
    setBusy(action);
    try {
      await fn();
      qc.removeQueries({ queryKey: ["work", work.id] });
      void qc.invalidateQueries({ queryKey: ["page", "ideas"] });
      void qc.invalidateQueries({ queryKey: ["page", "studio"] });
      return true;
    } catch (e) {
      toast.error(errorText(e));
      return false;
    } finally {
      setBusy("");
      setPending("");
    }
  }

  function star(v: Concept) {
    return run("star", async () => {
      const res = await apiFetch("/api/versions/" + v.id, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_starred: !v.is_starred }),
      });
      if (!res.ok) throw new Error("Tanlov saqlanmadi.");
      setWork({ ...work, versions: work.versions.map(item => item.id === v.id ? { ...v, is_starred: !v.is_starred } : item) });
    });
  }

  async function revise(text = instruction) {
    const brief = text.trim();
    if (!brief || busy) return;
    setPending(brief);
    setInstruction("");
    const done = await run("edit", async () => {
      const result = await postJson<Result>("/api/ai/ideas", { brief, source: { workId: work.id, versionId: selected.id } });
      setWork(result.work);
      select(result.work.current_version_id);
      setFavorites(false);
      void qc.invalidateQueries({ queryKey: ["page", "header"] });
      if (result.warning_uz) toast.info(result.warning_uz);
    });
    if (!done) setInstruction(brief);
  }

  function save(target: "save" | "editor" | "publish", v = selected) {
    return run(target, async () => {
      const { work: updated } = await patchWork(work.id, {
        title: v.params.idea.title, current_version_id: v.id, cover_version_id: v.id, garment_type: v.params.idea.garment,
      });
      setWork({ ...work, ...updated });
      select(v.id);
      if (target === "save") toast.success("Tanlangan variant “Mening ishlarim”ga saqlandi.");
      else router.push("/studio/" + work.id + "?mode=ai" + (target === "publish" ? "&tool=publish" : ""));
    });
  }

  /** "Qo'lda chizishda davom etish": a new Eskiz work with the selected idea at 30 % under the drawing. */
  function draw(v = selected) {
    return run("draw", async () => {
      const { work: created } = await postJson<{ work: { id: string } }>("/api/works", {
        title: v.params.idea.title, garment_type: v.params.idea.garment, reference_version_id: v.id, last_mode: "eskiz",
      });
      router.push("/studio/" + created.id + "?mode=eskiz");
    });
  }

  if (!selected) return <p className="ml-card p-6">Bu qoralamada g‘oya topilmadi. <Link className="font-bold text-violet-2" href="/studio/goya">Yangi g‘oya</Link></p>;
  const title = selected.params.idea.title;

  return (
    <div className="rise flex flex-col overflow-hidden rounded-[22px] border border-line bg-white lg:h-[calc(100dvh-112px)] lg:min-h-[640px]">
      {/* top bar */}
      <header className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2.5 sm:gap-3 sm:px-4">
        <Link href="/studio/goya" aria-label="Yangi g‘oya" title="Yangi g‘oya"
          className="grid size-9 place-items-center rounded-[10px] border border-line text-grey-1 hover:bg-ivory hover:text-ink">
          <ArrowLeft aria-hidden strokeWidth={SW} className="size-4" />
        </Link>
        <nav aria-label="Yo‘l" className="flex min-w-0 items-center gap-1.5 text-[13.5px]">
          <Link href="/studio" className="hidden text-grey-2 hover:text-ink sm:inline">Studio</Link>
          <span aria-hidden className="hidden text-line-2 sm:inline">/</span>
          <Link href="/studio/goya" className="hidden text-grey-2 hover:text-ink sm:inline">G‘oyalar</Link>
          <span aria-hidden className="hidden text-line-2 sm:inline">/</span>
          <span className="truncate font-bold">{title}</span>
        </nav>
        <span className="rounded-full bg-ivory-2 px-2 py-0.5 text-[11.5px] font-bold text-grey-1">{label(selected)}</span>
        <span className="hidden items-center gap-1 text-[12px] font-semibold text-sage md:inline-flex">
          {busy ? <><LoaderCircle aria-hidden strokeWidth={2} className="size-3.5 animate-spin" />Saqlanmoqda</> : <><Check aria-hidden strokeWidth={2.4} className="size-3.5" />Qoralamada saqlangan</>}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" loading={busy === "save"} disabled={!!busy} onClick={() => save("save")}>
            {busy !== "save" && <Bookmark aria-hidden strokeWidth={SW} className="size-4" />}<span className="hidden sm:inline">Ishlarimga saqlash</span>
          </Button>
          {refs[0] && (
            <Button size="sm" variant="secondary" loading={busy === "adopt"} disabled={!!busy} onClick={() => adopt(selected)} aria-label={"“" + refs[0].title + "” ishiga saqlash"}
              className="border-terracotta/50 bg-terracotta-soft text-terracotta-2 hover:bg-terracotta-soft">
              {busy !== "adopt" && <Bookmark aria-hidden strokeWidth={SW} className="size-4" />}<span className="hidden sm:inline">Ishga saqlash</span>
            </Button>
          )}
          <Button size="sm" variant="secondary" loading={busy === "draw"} disabled={!!busy} onClick={() => draw()} aria-label="Qo'lda chizishda davom etish" className="border-transparent bg-studio-cta text-white hover:border-transparent hover:bg-studio-cta-hover">
            {busy !== "draw" && <PenLine aria-hidden strokeWidth={SW} className="size-4" />}<span className="hidden sm:inline">Qo&apos;lda chizishda davom etish</span>
          </Button>
          <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => save("editor")} aria-label="Studioda tahrirlash">
            <Layers aria-hidden strokeWidth={SW} className="size-4" /><span className="hidden lg:inline">Studioda tahrirlash</span>
          </Button>
          <Button size="sm" variant="primary" disabled={!!busy} onClick={() => save("publish")}>
            <Upload aria-hidden strokeWidth={SW} className="size-4" /><span className="hidden md:inline">Portfolioga tayyorlash</span>
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col-reverse lg:flex-row">
        {/* chat */}
        <aside aria-label="AI bilan suhbat" className="flex min-h-0 flex-col border-line lg:w-[400px] lg:shrink-0 lg:border-r xl:w-[430px]">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5" aria-live="polite">
            {chain.map(v => {
              const sibling = !v.parent_id;
              const brief = splitBrief(v.prompt_uz);
              const show = sibling ? v === chain[0] : true;
              return (
                <div key={v.id} className="space-y-4">
                  {show && <UserBubble text={brief.text} tags={brief.tags} attached={(v.params.attached as AttachedRef[] | undefined) ?? []} />}
                  {show && (
                    <AiMessage steps={sibling
                      ? [["Brief tahlil qilindi", brief.tags.slice(0, 3).join(" · ") || "matn bo‘yicha"], ["Palitra tanlandi", v.params.idea.colors.length + " rang"], [roots.length + " ta render tayyor", ""]]
                      : [["O‘zgarishlar qo‘llandi", ""], ["Yangi versiya · " + label(v), ""]]}>
                      {sibling ? (v.params.attached ? "Ishingiz asosida uchta variant tayyorladim. Yoqqanini “Ishga saqlash” bilan ishingizga yangi versiya qiling." : "Brief tushunarli. Uchta yo‘nalish tayyorladim, birini tanlab rivojlantiring.") : v.params.idea.description}
                      {sibling && (
                        <div className="mt-2 grid grid-cols-[repeat(3,72px)] gap-1.5">
                          {roots.map(r => (
                            <button key={r.id} type="button" onClick={() => select(r.id)} aria-label={label(r) + " variantini tanlash"}
                              className={cn("relative overflow-hidden rounded-[10px] ring-offset-1 transition", r.id === selected.id ? "ring-2 ring-violet" : "hover:opacity-85")}>
                              <Media src={r.image_url} alt="" className="aspect-square" sizes="72px" />
                              <span className="absolute bottom-1 left-1 rounded-md bg-white px-1.5 text-[10px] font-extrabold">{label(r)}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </AiMessage>
                  )}
                </div>
              );
            })}
            {pending && (
              <>
                <UserBubble text={pending} tags={[]} />
                <AiMessage live steps={[["O‘zgarishlar tahlil qilindi", ""], ["Render qilinmoqda…", "1 render"]]}>
                  <span className="inline-flex items-center gap-2">{label(selected)} asosida yangi versiya tayyorlanmoqda
                    <span aria-hidden className="inline-flex gap-1">{[0, 1, 2].map(i => <span key={i} className="size-1.5 animate-pulse rounded-full bg-violet" style={{ animationDelay: i * 0.15 + "s" }} />)}</span>
                  </span>
                </AiMessage>
              </>
            )}
            <div ref={endRef} />
          </div>

          {/* composer */}
          <div className="border-t border-line p-3 sm:p-4">
            <div className="mb-2.5 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
              {quickEdits.map(text => (
                <button key={text} type="button" disabled={!!busy} onClick={() => setInstruction(text)}
                  className={cn("shrink-0 rounded-full border px-2.5 py-1 text-[12px] font-semibold transition-colors",
                    instruction === text ? "border-violet-line bg-violet-soft text-violet-2" : "border-line text-grey-1 hover:border-violet-line hover:text-ink")}>
                  {text}
                </button>
              ))}
            </div>
            <fieldset disabled={!!busy} className="rounded-[16px] border border-line-2 p-2.5 shadow-[0_4px_16px_-10px_rgb(0_0_0/0.2)] transition-shadow focus-within:border-violet focus-within:shadow-[0_0_0_3px_var(--color-violet-soft)]">
              <div className="mb-1.5 flex items-center gap-2 px-1 text-[12px] text-grey-1">
                <Media src={selected.image_url} alt="" className="size-5 rounded-[5px]" sizes="20px" />
                Tahrirlanmoqda: <b className="truncate text-ink">{label(selected)} · {title}</b>
              </div>
              <label htmlFor="changes" className="sr-only">Nimani o‘zgartiramiz?</label>
              <textarea id="changes" rows={2} maxLength={600} value={instruction}
                onChange={e => setInstruction(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.nativeEvent.isComposing) { e.preventDefault(); void revise(); }
                }}
                placeholder={busy === "edit" ? "AI ishlayapti, biroz kuting…" : "Nimani o‘zgartiramiz? Masalan, rangini zumradga almashtir…"}
                className="block max-h-36 min-h-11 w-full resize-none px-1 text-[14px] leading-6 [field-sizing:content] focus-visible:outline-none! placeholder:text-grey-2" />
              <div className="mt-1 flex items-center gap-2">
                <span className="truncate text-[11.5px] text-grey-1">{demo ? "Demo: rang, mato, yeng, cho‘ntak, belbog‘" : "1 render · Ctrl ↵"}</span>
                <button type="button" onClick={() => void revise()} disabled={!instruction.trim()} aria-label="Yangi versiya yaratish · 1 render"
                  className="ml-auto grid size-9 shrink-0 place-items-center rounded-full bg-violet text-white transition hover:bg-violet-2 disabled:bg-line-2">
                  {busy === "edit" ? <LoaderCircle aria-hidden strokeWidth={2} className="size-4 animate-spin" /> : <ArrowUp aria-hidden strokeWidth={2.2} className="size-4" />}
                </button>
              </div>
            </fieldset>
          </div>
        </aside>

        {/* canvas */}
        <section aria-label="Variantlar" className="relative min-h-0 flex-1 overflow-y-auto bg-ivory-2 p-4 [background-image:radial-gradient(#d6cfc3_1px,transparent_1px)] [background-size:20px_20px] sm:p-6">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h1 className="text-[clamp(24px,2.4vw,30px)] leading-tight">{title}</h1>
            <span className="text-[12.5px] text-grey-1">{versions.length} variant · {selected.params.idea.description}</span>
            <div className="ml-auto flex items-center gap-2">
              <div role="group" aria-label="Ko‘rinish" className="inline-flex rounded-[12px] bg-white/80 p-0.5 shadow-[0_0_0_1px_var(--color-line)]">
                {([[false, `Hammasi · ${versions.length}`], [true, `Sevimlilar · ${starred}`]] as const).map(([fav, text]) => (
                  <button key={text} type="button" aria-pressed={favorites === fav} onClick={() => setFavorites(fav)}
                    className={cn("inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[12.5px] font-semibold", favorites === fav ? "bg-ivory-2 text-ink shadow-[0_0_0_1.5px_rgb(23_23_23/0.45)]" : "text-grey-1 hover:text-ink")}>
                    {fav && <Heart aria-hidden strokeWidth={SW} className="size-3.5" />}{text}
                  </button>
                ))}
              </div>
              <Link href="/studio/goya" className="hidden h-9 items-center gap-1.5 rounded-[12px] border border-line bg-white px-3 text-[12.5px] font-bold hover:bg-ivory sm:inline-flex">
                <Plus aria-hidden strokeWidth={SW} className="size-4" />Yangi g‘oya
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
            {busy === "edit" && (
              <div className="flex flex-col rounded-[18px] bg-white p-2.5 shadow-[0_0_0_2px_var(--color-violet-line)]">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[12px]">
                  <Media src={selected.image_url} alt="" className="absolute! inset-0 scale-110 opacity-70 blur-xl" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-[12.5px] font-semibold text-violet-2">
                    <span className="grid size-12 place-items-center rounded-full bg-white/85 shadow-pop"><Spark className="size-5 text-violet" /></span>
                    Render qilinmoqda…
                  </div>
                </div>
                <div className="space-y-2 p-2"><div className="h-4 w-2/3 animate-[shimmer_1.4s_linear_infinite] rounded bg-[linear-gradient(90deg,#efebe3,#f7f5f0,#efebe3)] bg-[length:400px_100%]" /><div className="h-3 w-1/2 rounded bg-ivory-2" /></div>
              </div>
            )}
            {visible.map(v => {
              const idea = v.params.idea;
              const on = selected.id === v.id;
              return (
                <article key={v.id} className={cn("group flex min-w-0 flex-col rounded-[18px] bg-white p-2.5 transition-shadow",
                  on ? "shadow-[0_0_0_2px_var(--color-violet),0_18px_40px_-18px_rgb(118_84_196/0.4)]" : "shadow-[0_0_0_1px_var(--color-line),0_14px_30px_-22px_rgb(0_0_0/0.3)] hover:shadow-[0_0_0_1px_var(--color-line-2),0_18px_36px_-20px_rgb(0_0_0/0.35)]")}>
                  <div className="relative">
                    <button type="button" className="zoom-img block w-full overflow-hidden rounded-[12px]" aria-label={idea.title + " variantini tanlash"} onClick={() => select(v.id)}>
                      <Media src={v.image_url} alt={idea.title} className="aspect-[4/5]" sizes="(min-width: 1280px) 22vw, 45vw" />
                    </button>
                    <span className={cn("absolute left-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold", on ? "bg-violet text-white" : "bg-white text-ink")}>{label(v)}</span>
                    <button type="button" className="absolute right-2.5 top-2.5 grid size-9 place-items-center rounded-full bg-white/95 shadow-sm transition hover:scale-105" aria-label={idea.title + " sevimlilarga"} aria-pressed={v.is_starred} disabled={!!busy} onClick={() => star(v)}>
                      <Heart aria-hidden strokeWidth={SW} className={cn("size-[18px]", v.is_starred && "fill-violet text-violet")} />
                    </button>
                    <div className={cn("absolute inset-x-0 bottom-3 flex justify-center transition-opacity", on ? "opacity-100" : "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100")}>
                      <div className="flex gap-0.5 rounded-[12px] bg-white/95 p-1 text-[12px] font-bold text-ink shadow-[0_0_0_1px_var(--color-line),0_8px_20px_-10px_rgb(0_0_0/0.3)] backdrop-blur">
                        <button type="button" onClick={() => setPreview(v)} aria-label="Kattalashtirish" title="Kattalashtirish" className="grid size-8 place-items-center rounded-[9px] hover:bg-ivory"><Maximize2 aria-hidden strokeWidth={SW} className="size-4" /></button>
                        {v.params.attached ? (
                          <>
                            <button type="button" disabled={!!busy} onClick={() => adopt(v, (v.params.attached as AttachedRef[])[0])} className="inline-flex h-8 items-center gap-1.5 rounded-[9px] px-2.5 hover:bg-ivory"><Bookmark aria-hidden strokeWidth={SW} className="size-3.5" />Ishga saqlash</button>
                            <Link href={"/studio/" + (v.params.attached as AttachedRef[])[0].work_id + "?mode=ai"} aria-label="Studioda ochish" title="Studioda ochish" className="grid size-8 place-items-center rounded-[9px] hover:bg-ivory"><PenLine aria-hidden strokeWidth={SW} className="size-4" /></Link>
                          </>
                        ) : (
                          <button type="button" disabled={!!busy} onClick={() => save("editor", v)} aria-label="Studioda tahrirlash" title="Studioda tahrirlash" className="grid size-8 place-items-center rounded-[9px] hover:bg-ivory"><PenLine aria-hidden strokeWidth={SW} className="size-4" /></button>
                        )}
                        <button type="button" disabled={!!busy} onClick={() => { select(v.id); document.getElementById("changes")?.focus(); }} className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-violet px-3 hover:bg-violet-2"><Spark spin={false} className="size-3.5" />Rivojlantirish</button>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 px-1.5 pb-0.5 pt-2.5">
                    <h2 className="truncate text-[17px]">{idea.title}</h2>
                    <span aria-hidden className="ml-auto flex gap-1">{idea.colors.map((c, i) => <span key={i} title={c} className="h-3 w-[18px] rounded-[4px] border border-black/10" style={{ background: c }} />)}</span>
                  </div>
                  <p className="line-clamp-2 px-1.5 pb-1 text-[12.5px] text-grey-1">{idea.description}</p>
                </article>
              );
            })}
          </div>
          {!visible.length && !busy && (
            <div className="mx-auto mt-10 max-w-sm rounded-[18px] bg-white p-6 text-center shadow-[0_0_0_1px_var(--color-line)]">
              <Heart aria-hidden strokeWidth={SW} className="mx-auto mb-2 size-6 text-violet" />
              <p className="text-[14px] text-grey-1">Sevimli variantni belgilash uchun rasm ustidagi yurakchani bosing.</p>
            </div>
          )}
          {drafts.length > 1 && (
            <div className="mt-8 flex flex-wrap items-center gap-2">
              <span className="text-[12px] font-bold tracking-[0.12em] text-grey-2 uppercase">Boshqa g‘oyalar</span>
              {drafts.filter(d => d.id !== work.id).slice(0, 8).map(d => <Link className={chip(false)} key={d.id} href={workUrl(d.id)}>{d.title}</Link>)}
            </div>
          )}
        </section>
      </div>

      <Dialog open={!!preview} onOpenChange={open => { if (!open) setPreview(null); }}>
        {preview && <DialogContent title={preview.params.idea.title} description={preview.params.idea.description} className="w-[min(80vh,calc(100vw-32px))]">
          <Media src={preview.image_url} alt={preview.params.idea.title} className="aspect-square rounded-xl" sizes="80vw" />
        </DialogContent>}
      </Dialog>
    </div>
  );
}

function UserBubble({ text, tags, attached = [] }: { text: string; tags: string[]; attached?: AttachedRef[] }) {
  if (!text && !tags.length && !attached.length) return null;
  return (
    <div className="ml-auto w-fit max-w-[88%] rounded-[16px] rounded-br-[4px] border border-line bg-ivory px-3.5 py-2.5 text-[13.5px]">
      {attached.length > 0 && (
        <ul aria-label="Biriktirilgan ishlar" className="mb-2 flex flex-wrap gap-1.5" data-testid="bubble-attachments">
          {attached.map(a => <AttachedThumb key={a.version_id} item={a} />)}
        </ul>
      )}
      {text && <p className="whitespace-pre-line wrap-anywhere">{text}</p>}
      {tags.length > 0 && (
        <div className={cn("flex flex-wrap gap-1", text && "mt-2")}>
          {tags.map(t => <span key={t} className="rounded-[8px] border border-line bg-white px-2 py-0.5 text-[11px] font-bold text-grey-1">{t}</span>)}
        </div>
      )}
    </div>
  );
}

/** The attached work's picture, read from the owner's work (signed URLs are not stored in version params). */
function AttachedThumb({ item }: { item: AttachedRef }) {
  const { data } = useQuery({
    queryKey: ["work", item.work_id],
    queryFn: async () => (await (await apiFetch("/api/works/" + item.work_id)).json()).work as WorkDetailDTO,
    staleTime: 60_000,
  });
  const url = data?.versions.find(v => v.id === item.version_id)?.image_url ?? data?.cover_url ?? null;
  return (
    <li className="inline-flex max-w-[200px] items-center gap-1.5 rounded-[10px] border border-terracotta/40 bg-terracotta-soft py-0.5 pl-0.5 pr-2 text-[12px] font-semibold">
      {url ? <Media src={url} alt="" className="size-7 shrink-0 rounded-[7px]" sizes="28px" /> : <span className="size-7 shrink-0 rounded-[7px] bg-white" />}
      <span className="truncate">{item.title}</span>
    </li>
  );
}

function AiMessage({ steps, live, children }: { steps: [string, string][]; live?: boolean; children: ReactNode }) {
  return (
    <div className="flex gap-2.5">
      <span className="grid size-7 shrink-0 place-items-center rounded-[9px] bg-violet-soft text-violet"><Spark spin={!!live} className="size-4" /></span>
      <div className="min-w-0 flex-1 text-[13.5px]">
        <p className="mb-1 text-[12px] font-extrabold">Andoza AI</p>
        <div>{children}</div>
        <ul className="mt-2 overflow-hidden rounded-[12px] border border-line">
          {steps.map(([text, meta], i) => {
            const running = live && i === steps.length - 1;
            return (
              <li key={text} className="flex items-center gap-2 border-t border-line px-3 py-2 text-[12.5px] first:border-t-0">
                {running
                  ? <LoaderCircle aria-hidden strokeWidth={2} className="size-3.5 animate-spin text-violet" />
                  : <Check aria-hidden strokeWidth={2.4} className="size-3.5 text-sage" />}
                <span>{text}</span>
                {meta && <span className="ml-auto truncate pl-2 text-[11.5px] text-grey-1">{meta}</span>}
              </li>
            );
          })}
        </ul>
        {live && <div className="mt-2 h-1 overflow-hidden rounded-full bg-violet-soft"><div className="h-full w-1/2 animate-[shimmer_1.2s_linear_infinite] rounded-full bg-[linear-gradient(90deg,transparent,var(--color-violet),transparent)] bg-[length:400px_100%]" /></div>}
      </div>
    </div>
  );
}
