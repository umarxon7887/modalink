"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, Search, LoaderCircle, SlidersHorizontal, X, Check, Heart, Maximize2, Shuffle, Sparkles } from "lucide-react";
import { SearchBox } from "@/components/layout/topbar";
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
import type { WorkDetailDTO, VersionDTO } from "@/lib/data/types";
import { cn } from "@/lib/utils";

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
  { title: "Ipak nafasi", image: "d15-1", colors: ["#f4e3c6", "#cfa571", "#ab6656"], prompt: "Fil suyagi rangidagi uzun ipak ko'ylak. Keng etak, nozik oltin kashtalar va yengil shoyi yenglar." },
  { title: "Shahar ritmi", image: "d03-3", colors: ["#78825b", "#76383b", "#ddbe94"], prompt: "Kuzgi streetwear kurtka, keng cho'ntaklar va geometrik adras naqshi. Zaytun va anor ranglarini uyg'unlashtiring." },
  { title: "Sokin ranglar", image: "d12-2", colors: ["#626a4d", "#ae9977", "#e9dfc9"], prompt: "Zaytun rangli klassik kostyum. Beli toraytirilgan pidjak, keng shim va yoqada nozik milliy naqsh." },
  { title: "Milliy meros", image: "d19-1", colors: ["#49243c", "#ac6d3f", "#efd0a2"], prompt: "To'q binafsha uzun chopon, oltin kashtali hoshiya, belbog' va keng yenglar." },
  { title: "Atlas jilosi", image: "d01-1", colors: ["#974937", "#dfbd87", "#583641"], prompt: "Atlas matosidan belbog'li yozgi ko'ylak. Anor va qum rangidagi yirik ikat naqshlari." },
  { title: "Erkin uslub", image: "d14-1", colors: ["#263348", "#a45d41", "#debb8c"], prompt: "To'q ko'k keng jinsi shimga mos kalta adras kurtka. Asimmetrik bichim va erkin yenglar." },
  { title: "Bahor nafasi", image: "d21-3", colors: ["#e5d6bc", "#b79453", "#875342"], prompt: "Bahor uchun qaymoqrang bluzka. Yengsiz bichim, yelkada nozik zar ipli gul naqshlari." },
  { title: "Kuz ohangi", image: "d12-1", colors: ["#893d2d", "#ce9168", "#574036"], prompt: "G'isht rangli kuzgi kostyum. Uzun pidjak, tekis shim va belbog'da ikat naqshi." },
];
const sampleCount = 4;

const chip = (on: boolean) => cn("rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors",
  on ? "border-violet bg-violet-soft text-violet-2" : "border-line bg-white hover:border-violet");
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const workUrl = (id: string) => "/studio/goya?work=" + id;

export function IdeaStudio() {
  return (
    <PageData name="ideas">
      {({ demo, drafts, detail }) => (
        <div className={cn("page-rise mx-auto pb-10", detail ? "max-w-[1240px]" : "w-full")}>
          {detail ? <Gallery key={detail.id} initial={detail} demo={demo} /> : <Brief drafts={drafts} />}
          {detail && drafts.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-3 text-[22px]">Saqlangan g&apos;oyalar</h2>
              <div className="flex flex-wrap gap-2">
                {drafts.map(d => <Link className={chip(detail?.id === d.id)} key={d.id} href={workUrl(d.id)}>{d.title}</Link>)}
              </div>
            </section>
          )}
        </div>
      )}
    </PageData>
  );
}

type Result = { work: WorkDetailDTO; warning_uz?: string };
const errorText = (e: unknown) => e instanceof Error ? e.message : "Qayta urinib ko'ring.";

const modules = [
  { id: "search", label: "Qidiruv" },
  { id: "saved", label: "Saqlangan g'oyalar" },
  { id: "inspiration", label: "Ilhom uchun" },
  { id: "works", label: "Mening ishlarim" },
] as const;

function Brief({ drafts }: Pick<PageDataOf<"ideas">, "drafts">) {
  const [active, setActive] = useState<typeof modules[number]["id"]>("inspiration");
  const [sampleStart, setSampleStart] = useState(0);
  const [prompt, setPrompt] = useState("");
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [color, setColor] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const qc = useQueryClient();
  const selected = Object.entries(choices).filter(([, value]) => value);
  const brief = [
    prompt.trim(),
    ...categories.flatMap(({ label }) => choices[label] ? [label + " — " + choices[label]] : []),
    color && "Palitra — " + color + " " + palettes.find(p => p.name === color)?.colors.join(" "),
  ].filter(Boolean).join("\n");

  function surprise() {
    setChoices(Object.fromEntries(categories.map(c => [c.label, pick(c.options)])));
    setColor(pick(palettes).name);
    setError("");
  }

  async function generate() {
    if (!brief) return setError("G'oyangizni yozing, biror variantni tanlang yoki “Meni hayratlantir”ni bosing.");
    setBusy(true);
    setError("");
    try {
      const { work, warning_uz } = await postJson<Result>("/api/ai/ideas", { brief });
      if (warning_uz) toast.info(warning_uz);
      void qc.invalidateQueries({ queryKey: ["page", "header"] });
      void qc.invalidateQueries({ queryKey: ["page", "studio"] });
      router.push(workUrl(work.id));
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  return (
    <>
      <section className="@container relative isolate overflow-hidden rounded-[24px] bg-[#f1e9de]">
        <Media src="/media/hero/studio.webp" alt="" priority sizes="100vw" position="76% 50%"
          className="pointer-events-none absolute! inset-y-0 right-0 -z-10 w-[56%] [mask-image:linear-gradient(to_right,transparent_27%,black_75%)] @min-[780px]:[mask-image:linear-gradient(to_right,transparent_16%,black_46%)]" />
        <div className="p-3 pt-6 @min-[580px]:p-7 @min-[780px]:w-[65%] @min-[960px]:p-10 @min-[1200px]:p-14">
          <div className="mb-3 flex items-center gap-2 pl-2 text-[11px] font-bold tracking-[0.17em] text-violet-2 uppercase">
            <Spark spin={false} className="size-4" /> AI dizayner
          </div>
          <h1 className="mb-6 max-w-[58%] pl-2 text-[clamp(30px,4.4cqw,58px)] leading-[1.1] @min-[780px]:max-w-none">
            Bugun nima <em className="text-violet-2!">yaratamiz?</em>
          </h1>
          <fieldset disabled={busy} className="min-w-0 rounded-[18px] border border-white bg-white p-3 shadow-[0_5px_24px_-10px_#38291d38] transition-shadow focus-within:border-violet focus-within:ring-2 focus-within:ring-violet-soft sm:p-4">
            <textarea id="idea" aria-label="G'oyangiz" maxLength={800} rows={2} value={prompt}
              onChange={e => { setPrompt(e.target.value); setError(""); }}
              onKeyDown={e => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void generate();
                }
              }}
              className="mb-3 block max-h-40 min-h-14 w-full resize-none px-1 py-1 text-base leading-6 [field-sizing:content] focus-visible:outline-none! placeholder:text-grey-1"
              placeholder="G‘oyangizni yozing. Masalan, adrasdan bahorgi ko‘ylak…" />
            {(selected.length > 0 || color) && (
              <div className="mb-3 flex flex-wrap gap-1.5 px-1">
                {[...selected, ...(color ? [["Ranglar", color]] : [])].map(([label, value]) => (
                  <button key={label} aria-label={value + " tanlovini olib tashlash"}
                    className="inline-flex items-center gap-1 rounded-full bg-violet-soft px-3 py-1.5 text-xs font-semibold text-violet-2 hover:bg-violet-line"
                    onClick={() => label === "Ranglar" ? setColor("") : setChoices({ ...choices, [label]: "" })}>
                    {value}<X className="size-3.5" />
                  </button>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2">
              <Dialog>
                <DialogTrigger onClick={() => setError("")} className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-3 text-[13px] font-semibold hover:bg-ivory">
                  <SlidersHorizontal className="size-4" /> Sozlamalar
                </DialogTrigger>
                <DialogContent title="Dizayn sozlamalari" description="Barcha tanlovlar ixtiyoriy" className="w-[min(700px,calc(100vw-24px))] p-4 sm:p-6">
                  <div className="space-y-4">
                    {categories.map(({ label, options }) => (
                      <fieldset key={label}>
                        <legend className="mb-2 font-bold">{label}</legend>
                        <div className={label === "Kiyim turi" ? "grid grid-cols-4 gap-2 sm:grid-cols-7" : "flex flex-wrap gap-2"}>
                          {options.map(option => (
                            <button key={option} aria-pressed={choices[label] === option}
                              className={cn(chip(choices[label] === option), garmentIcons[option] && "rounded-xl px-0 pt-0 text-xs")}
                              onClick={() => setChoices({ ...choices, [label]: choices[label] === option ? "" : option })}>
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
                          <button key={name} aria-pressed={color === name} className={cn("rounded-xl border p-1.5 text-[11px] font-semibold", name === color ? "border-violet bg-violet-soft" : "border-line hover:border-violet")}
                            onClick={() => setColor(name === color ? "" : name)}>
                            <span className="mb-1 flex h-7 overflow-hidden rounded-md">{colors.map(c => <span key={c} className="flex-1" style={{ background: c }} />)}</span>
                            {name}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  </div>
                  <div className="sticky -bottom-4 mt-4 flex items-center justify-between gap-2 border-t border-line bg-white py-3 sm:-bottom-6">
                    <button className="text-xs font-bold text-violet-2" onClick={() => { setChoices({}); setColor(""); }}>Tanlovlarni tozalash</button>
                    <DialogClose className="rounded-full bg-violet px-5 py-2.5 font-bold text-white hover:bg-violet-2">Tayyor</DialogClose>
                  </div>
                </DialogContent>
              </Dialog>
              <button onClick={surprise} aria-label="Meni hayratlantir" title="Meni hayratlantir"
                className="inline-flex size-10 items-center justify-center gap-2 rounded-full text-[13px] font-semibold text-violet-2 hover:bg-violet-soft @min-[880px]:w-auto @min-[880px]:px-2">
                <Shuffle className="size-4" /><span className="hidden @min-[880px]:inline">Meni hayratlantir</span>
              </button>
              <button onClick={generate} aria-label="G'oya yaratish · 3 render" title="G‘oya yaratish (Ctrl + Enter)"
                className="ml-auto inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-violet px-3 text-sm font-bold text-white transition-colors hover:bg-violet-2 disabled:cursor-wait sm:px-5">
                {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
                <span className="hidden @min-[330px]:inline">{busy ? "Kuting…" : "Yaratish"}</span>
              </button>
            </div>
            {error && <p role="alert" className="px-2 pt-3 text-danger-text">{error}</p>}
          </fieldset>
          <p role="status" className="mt-3 w-fit rounded-full bg-[#f1e9de]/95 px-2 py-1 text-xs font-medium text-grey-1">
            {busy ? "Uchta g‘oya tayyorlanmoqda…" : "3 render · Uchala variant birga saqlanadi"}
          </p>
        </div>
      </section>
      <section aria-label="Studio bo‘limlari" className="@container mt-8 sm:mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Bo‘lim tanlash"
            className="grid w-full grid-cols-2 rounded-[24px] border border-line-2 bg-ivory-2 p-1 @min-[540px]:inline-flex @min-[540px]:w-auto">
            {modules.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={active === id} aria-controls="idea-module"
                onClick={() => setActive(id)}
                className={cn("inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-2 py-1 text-[13px] font-semibold transition-colors focus-visible:outline-violet @min-[540px]:px-4",
                  active === id
                    ? "bg-obsidian text-white"
                    : "text-grey-1 hover:bg-white hover:text-ink")}>
                {id === "search" && <Search aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />}
                {label}
              </button>
            ))}
          </div>
          {active === "inspiration" && (
            <div className="flex w-full items-center gap-2 @min-[690px]:w-auto">
              <span className="mr-auto text-xs font-medium text-grey-1 @min-[690px]:hidden @min-[850px]:mr-2 @min-[850px]:inline">Namuna tanlang</span>
              <span aria-live="polite" className="text-xs font-semibold tabular-nums text-grey-1">{sampleStart / sampleCount + 1} / {inspirations.length / sampleCount}</span>
              {[-1, 1].map(direction => (
                <button key={direction} aria-label={direction < 0 ? "Oldingi namunalar" : "Keyingi namunalar"}
                  onClick={() => setSampleStart(start => (start + direction * sampleCount + inspirations.length) % inspirations.length)}
                  className="grid size-10 place-items-center rounded-full border border-line-2 transition-colors hover:bg-white">
                  {direction < 0 ? <ArrowLeft className="size-4" /> : <ArrowRight className="size-4" />}
                </button>
              ))}
            </div>
          )}
        </div>
        <div id="idea-module" className="mt-4 sm:mt-5">
          <div hidden={active !== "search"}>
            <div className="flex justify-center py-4"><SearchBox /></div>
          </div>
          {active === "saved" && (
            drafts.length ? (
              <div className="grid max-h-80 gap-2 overflow-y-auto sm:grid-cols-2">
                {drafts.map(d => (
                  <Link key={d.id} href={workUrl(d.id)} className="flex min-w-0 items-center gap-3 rounded-xl border border-line p-4 text-sm font-semibold hover:bg-violet-soft">
                    <Bookmark className="size-4 shrink-0 text-violet" />
                    <span className="truncate">{d.title}</span>
                    <ArrowRight className="ml-auto size-4 shrink-0" />
                  </Link>
                ))}
              </div>
            ) : <p className="py-6 text-center text-sm text-grey-1">Yaratgan g‘oyalaringiz shu yerda saqlanadi.</p>
          )}
          {active === "works" && (
            <PageData name="studio">
              {({ works }) => works.length ? (
                <div className="grid max-h-80 gap-x-5 overflow-y-auto sm:grid-cols-2">
                  {works.map(work => <WorkCard key={work.id} work={work} href={`/studio/${work.id}`} compact />)}
                </div>
              ) : <p className="py-6 text-center text-sm text-grey-1">Hozircha ishlaringiz yo‘q.</p>}
            </PageData>
          )}
          {active === "inspiration" && (
            <div className="grid grid-cols-2 gap-3 @min-[660px]:grid-cols-4 @min-[660px]:gap-5">
              {inspirations.slice(sampleStart, sampleStart + sampleCount).map(({ image, title, colors, prompt: example }) => (
                <button key={title} disabled={busy} aria-pressed={prompt === example} className="group relative min-w-0 rounded-2xl text-left focus-visible:outline-violet" onClick={() => {
                  setPrompt(example); setChoices({}); setColor(""); setError(""); document.getElementById("idea")?.focus();
                }}>
                  <Media src={`/media/works/${image}.webp`} alt="" sizes="(min-width: 960px) 23vw, 45vw" position="50% 15%"
                    className="aspect-[4/5] rounded-2xl group-aria-pressed:ring-2 group-aria-pressed:ring-violet group-aria-pressed:ring-offset-2 @min-[900px]:aspect-[9/10]"
                    imgClassName="motion-safe:transition-transform motion-safe:duration-500 group-hover:scale-105" />
                  <span className="absolute top-3 right-3 grid size-8 place-items-center rounded-full bg-white/90 transition-colors group-hover:bg-white group-aria-pressed:bg-violet group-aria-pressed:text-white">
                    {prompt === example ? <Check className="size-4" /> : <ArrowUpRight className="size-4" />}
                  </span>
                  <span className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="serif text-base leading-tight @min-[960px]:text-xl">{title}</span>
                    <span aria-hidden className="flex -space-x-1">
                      {colors.map(c => <span key={c} className="size-4 rounded-full border border-ivory" style={{ backgroundColor: c }} />)}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

type Concept = VersionDTO & { params: { idea: Idea } };

function Gallery({ initial, demo }: { initial: WorkDetailDTO; demo: boolean }) {
  const [work, setWork] = useState(initial);
  const [selectedId, select] = useState(initial.current_version_id);
  const [preview, setPreview] = useState<Concept | null>(null);
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState("");
  const [favorites, setFavorites] = useState(false);
  const router = useRouter();
  const qc = useQueryClient();
  const versions = work.versions.filter((v): v is Concept => !!v.params?.idea);
  const selected = versions.find(v => v.id === selectedId) ?? versions[0];
  const visible = favorites ? versions.filter(v => v.is_starred) : versions;
  const conversation: Concept[] = [];
  for (let v: Concept | undefined = selected; v; ) {
    conversation.unshift(v);
    const parent: string | null = v.parent_id;
    v = versions.find(item => item.id === parent);
  }

  async function run(action: string, fn: () => Promise<void>) {
    if (busy) return;
    setBusy(action);
    try {
      await fn();
      qc.removeQueries({ queryKey: ["work", work.id] });
      void qc.invalidateQueries({ queryKey: ["page", "ideas"] });
      void qc.invalidateQueries({ queryKey: ["page", "studio"] });
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy("");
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

  function revise() {
    return run("edit", async () => {
      const result = await postJson<Result>("/api/ai/ideas", {
        brief: instruction.trim(), source: { workId: work.id, versionId: selected.id },
      });
      setWork(result.work);
      select(result.work.current_version_id);
      setInstruction("");
      setFavorites(false);
      void qc.invalidateQueries({ queryKey: ["page", "header"] });
      if (result.warning_uz) toast.info(result.warning_uz);
    });
  }

  function save(target: "save" | "editor" | "publish", v = selected) {
    return run(target, async () => {
      const { work: updated } = await patchWork(work.id, {
        title: v.params.idea.title, current_version_id: v.id, cover_version_id: v.id, garment_type: v.params.idea.garment,
      });
      setWork({ ...work, ...updated });
      select(v.id);
      if (target === "save") toast.success("Tanlangan variant “Mening ishlarim”ga saqlandi.");
      else router.push("/studio/" + work.id + (target === "publish" ? "?tool=publish" : ""));
    });
  }

  function choose(v: Concept) {
    select(v.id);
    setInstruction("");
    document.getElementById("revision")?.scrollIntoView({ block: "start" });
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[clamp(30px,3.3vw,46px)] leading-tight">Sizning <em>g&apos;oyalaringiz</em></h1>
        <div className="flex flex-wrap gap-2">
          <button className={chip(favorites)} aria-pressed={favorites} onClick={() => setFavorites(!favorites)}>
            Sevimlilar ({versions.filter(v => v.is_starred).length})
          </button>
          <Link className={chip(false)} href="/studio/goya">Yangi g&apos;oya</Link>
        </div>
      </div>
      <p className="mb-5 text-grey-1">Variantlar qoralamada saqlandi. Istalganini tanlab, o&apos;zgartirishingiz mumkin.</p>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((v) => {
          const idea = v.params.idea;
          return (
            <article key={v.id} className={cn("ml-card flex min-w-0 flex-col overflow-hidden", selected.id === v.id && "ring-2 ring-violet")}>
              <div className="relative">
                <button className="zoom-img block w-full" aria-label={idea.title + " rasmini kattalashtirish"} onClick={() => setPreview(v)}>
                  <Media src={v.image_url} alt={idea.title} className="aspect-square" />
                  <Maximize2 className="absolute bottom-3 right-3 size-8 rounded-full bg-white/90 p-2" />
                </button>
                <button className="absolute right-3 top-3 rounded-full bg-white p-2.5 shadow-sm" aria-label={idea.title + " sevimlilarga"} aria-pressed={v.is_starred} disabled={!!busy} onClick={() => star(v)}>
                  <Heart className={cn("size-5", v.is_starred && "fill-violet text-violet")} />
                </button>
                {v.parent_id && <span className="absolute left-3 top-3 rounded-pill bg-white px-3 py-1 text-xs font-semibold">Tahrir · {versions.indexOf(v) - 2}</span>}
              </div>
              <div className="flex flex-1 flex-col gap-3 p-4">
                <h2 className="text-[22px]">{idea.title}</h2>
                <div className="flex gap-1.5">
                  {idea.colors.map((color, i) => <span key={i} title={color} className="h-5 w-10 rounded-md border border-black/10" style={{ background: color }} />)}
                </div>
                <p className="flex-1 text-grey-1">{idea.description}</p>
                <Button disabled={!!busy} variant={selected.id === v.id ? "primary" : "secondary"} onClick={() => choose(v)}>
                  {selected.id === v.id && <Check className="size-4" />} G&apos;oyani rivojlantirish
                </Button>
                <button disabled={!!busy} className="py-1 font-semibold text-violet-2 hover:underline" onClick={() => save("editor", v)}>Studioda tahrirlash</button>
              </div>
            </article>
          );
        })}
      </div>
      {!visible.length && <p className="ml-card p-5">Sevimli variantni belgilash uchun rasm ustidagi yurakchani bosing.</p>}

      <section id="revision" className="ml-card mt-7 grid scroll-mt-5 gap-6 p-4 md:grid-cols-[0.8fr_1.2fr] md:p-6">
        <div>
          <Media src={selected.image_url} alt={selected.params.idea.title} className="aspect-square rounded-xl" />
          <div className="mt-3 grid gap-2">
            <Button loading={busy === "save"} disabled={!!busy} variant="ai-plain" onClick={() => save("save")}>Mening ishlarimga saqlash</Button>
            <Button disabled={!!busy} variant="dark" onClick={() => save("editor")}>Studioda davom ettirish <ArrowRight className="size-4" /></Button>
            <Button disabled={!!busy} onClick={() => save("publish")}>Portfolio va katalogga tayyorlash</Button>
            <p className="text-xs leading-relaxed text-grey-1">Nashrdan oldin tavsif va ko&apos;rinishni tanlaysiz. Muharrir kompyuterda ishlaydi.</p>
          </div>
        </div>
        <div className="min-w-0">
          <h2 className="mb-4 text-[26px]">{selected.params.idea.title}</h2>
          <div className="space-y-3" aria-live="polite">
            {conversation.map(v => (
              <div key={v.id} className="space-y-2">
                <p className="ml-auto w-fit max-w-[92%] whitespace-pre-line rounded-2xl rounded-br-sm bg-ivory px-4 py-3 wrap-anywhere">{v.prompt_uz}</p>
                <p className="flex items-start gap-2 rounded-2xl rounded-bl-sm bg-violet-soft p-3"><Spark spin={false} className="mt-0.5 text-violet" />{v.params.idea.description}</p>
              </div>
            ))}
          </div>
          <fieldset disabled={!!busy} className="mt-5 space-y-3">
            <label htmlFor="changes" className="font-bold">Nimani o&apos;zgartiramiz?</label>
            <textarea id="changes" rows={3} maxLength={600} className="mt-2 block w-full rounded-xl border border-line-2 p-3 outline-violet" placeholder="Masalan, rangini zumrad yashilga o'zgartir…" value={instruction} onChange={e => setInstruction(e.target.value)} />
            <div className="flex flex-wrap gap-2">
              {["Yenglarini uzunroq qil", "Naqshlarni kamaytir", "Zumrad rangga o'zgartir", "Qishki variantini yarat"].map(text => (
                <button key={text} className={chip(instruction === text)} onClick={() => setInstruction(text)}>{text}</button>
              ))}
            </div>
            {demo && <p className="text-xs leading-relaxed text-grey-1">Demo rejimida rang, mato, yeng, cho&apos;ntak va belbog&apos;ni sinab ko&apos;ring.</p>}
            <Button className="w-full" variant="primary" loading={busy === "edit"} disabled={!instruction.trim()} onClick={revise}>
              <Sparkles className="size-4" /> Yangi versiya yaratish · 1 render
            </Button>
          </fieldset>
        </div>
      </section>
      <Dialog open={!!preview} onOpenChange={open => { if (!open) setPreview(null); }}>
        {preview && <DialogContent title={preview.params.idea.title} className="w-[min(80vh,calc(100vw-32px))]">
          <Media src={preview.image_url} alt={preview.params.idea.title} className="aspect-square rounded-xl" sizes="80vw" />
        </DialogContent>}
      </Dialog>
    </>
  );
}
