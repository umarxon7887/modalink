"use client";
import { ArrowRight, ChevronDown, ImageIcon, SlidersHorizontal, Star, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { DesignerCard } from "@/components/designer-card";
import { Breadcrumbs, EmptyState, Face, Media, Spark } from "@/components/ui/ml";
import { SegmentedControl } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { WorkTile, WorkTileSkeleton } from "@/components/work-card";
import { apiFetch } from "@/lib/api-client";
import { COLOR_FAMILIES } from "@/lib/color-family";
import type { WorkCardDTO } from "@/lib/data/types";
import type { Curated } from "@/lib/katalog";
import type { DesignerMatch } from "@/lib/match-service";
import { CITIES, FABRICS, GARMENT_OPTIONS, SEASONS, STYLE_CHIPS } from "@/lib/tags-dict";
import { cn } from "@/lib/utils";

type Filters = { garment_type?: string; style?: string; city?: string[]; season?: string; fabric?: string; color?: string; grad_year?: number; ready?: boolean };
type ScoredWork = WorkCardDTO & { score?: number | null; why_uz?: string | null };
type Understood = { keywords_en: string[]; filters: Filters };
type Sort = "for_me" | "new" | "popular" | "views";

// English keyword → Uzbek label for the "understood" chips
const EN_UZ: Record<string, string> = Object.fromEntries([
  ...GARMENT_OPTIONS.map((g) => [g.en, g.uz.toLowerCase()]),
  ...FABRICS.map((f) => [f.en, f.uz.toLowerCase()]),
  ["dress", "ko'ylak"], ["pastel", "pastel"], ["red", "qizil"], ["blue", "ko'k"], ["gold", "oltin"], ["white", "oq"], ["black", "qora"], ["green", "yashil"],
  ["long sleeves", "uzun yeng"], ["short sleeves", "qisqa yeng"], ["pocket", "cho'ntak"], ["belt", "kamar"], ["festive", "bayram"], ["office", "ofis"], ["casual", "kundalik"],
]);
const kwLabel = (k: string) => {
  const style = STYLE_CHIPS.find((s) => s.en === k);
  if (style) return `uslub: ${style.uz.toLowerCase()}`;
  const season = SEASONS.find((s) => s.en === k);
  if (season) return `mavsum: ${season.uz}`;
  return EN_UZ[k] ?? k;
};

const STYLES = [
  { v: "ethno", l: "Zamonaviy etno" }, { v: "minimalist", l: "Minimalizm" }, { v: "classic", l: "Klassika" }, { v: "couture", l: "Haute couture" },
  { v: "romantic", l: "Romantik" }, { v: "avant-garde", l: "Avangard" }, { v: "oversize", l: "Oversize" }, { v: "resort", l: "Resort" },
  { v: "streetwear", l: "Ko'cha uslubi" }, { v: "eco", l: "Eko" },
];
const POPULAR = ["Ikat motivlari", "Kapsula kolleksiya", "Ekologik moda", "Ipak", "Gender-neytral", "Upcycling"];
const PLACEHOLDERS = ["Bahor uchun zamonaviy milliy uslubdagi ayollar kiyimi, tabiiy mato", "Ikat naqshli oversize erkaklar kurtkasi", "Toshkentdagi ishga tayyor aksessuar dizaynerlari"];
const SORTS: { v: Sort; l: string }[] = [
  { v: "for_me", l: "Tavsiya etilgan" },
  { v: "new", l: "Yangi" },
  { v: "popular", l: "Trenddagilar" },
  { v: "views", l: "Ko'p ko'rilgan" },
];
const PAGE = 16;

/** Typewriter placeholder for the AI search box (pauses while the user types; static under reduced motion). */
function useTypewriter(active: boolean) {
  const [text, setText] = useState(`"${PLACEHOLDERS[0]}"`);
  useEffect(() => {
    if (!active || window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("shot")) return;
    let pi = 0;
    let ci = 0;
    let del = false;
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      const s = PLACEHOLDERS[pi];
      setText(`"${s.slice(0, ci)}${ci < s.length ? "|" : '"'}`);
      if (!del && ci < s.length) ci++;
      else if (!del) {
        del = true;
        t = setTimeout(tick, 2200);
        return;
      } else if (ci > 0) ci = Math.max(0, ci - 3);
      else {
        del = false;
        pi = (pi + 1) % PLACEHOLDERS.length;
      }
      t = setTimeout(tick, del ? 18 : 42);
    };
    t = setTimeout(tick, 600);
    return () => clearTimeout(t);
  }, [active]);
  return text;
}

/** Filter dropdown: pill trigger + popover of options (multi for city, single otherwise). */
function FilterMenu({ label, items, isOn, onPick, count }: { label: string; items: { v: string | number; l: string; hex?: string }[]; isOn: (v: string | number) => boolean; onPick: (v: string | number) => void; count: number }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div className="relative" ref={box}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "btn-lift inline-flex h-[38px] items-center gap-2 rounded-[11px] border px-3.5 text-[13.5px] font-bold",
          count ? "border-violet-line bg-violet-soft text-violet-2" : "border-line bg-white text-ink hover:border-line-2",
        )}
      >
        {label}
        {count > 0 && <span className="rounded-full bg-violet px-1.5 text-[11px] text-white">{count}</span>}
        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} strokeWidth={1.8} aria-hidden />
      </button>
      {open && (
        <div role="group" aria-label={label} className="rise absolute left-0 top-[46px] z-30 flex w-[270px] flex-wrap gap-1.5 rounded-card border border-line bg-white p-3 shadow-pop">
          {items.map((it) => {
            const on = isOn(it.v);
            return (
              <button
                key={String(it.v)}
                type="button"
                aria-pressed={on}
                onClick={() => onPick(it.v)}
                className={cn("inline-flex h-[30px] items-center gap-1.5 rounded-pill border px-3 text-[12.5px] font-semibold transition-colors", on ? "border-violet bg-violet text-white" : "border-line bg-white hover:bg-ivory")}
              >
                {it.hex && <span aria-hidden className="size-3 rounded-full border border-black/15" style={{ background: it.hex }} />}
                {it.l}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CuratedBlocks({ c, onDesigners, total }: { c: Curated; onDesigners: () => void; total: number }) {
  const dow = c.designerOfWeek;
  const people = [...(dow ? [dow.profile] : []), ...c.newGraduates].slice(0, 4);
  const n = Math.min(12, total);
  return (
    <div className="grid items-stretch gap-4 lg:grid-cols-[2fr_1fr]" data-testid="curated">
      <section aria-labelledby="dow-h" className="on-dark relative isolate min-h-[176px] overflow-hidden rounded-card bg-obsidian text-white">
        <div className="kb absolute inset-0 -z-10">
          <Media src="/media/hero/katalog.webp" alt="" className="h-full w-full" sizes="(max-width: 1024px) 100vw, 66vw" priority />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-obsidian/85 via-obsidian/45 to-transparent" aria-hidden />
        <div className="flex h-full flex-col justify-between gap-4 p-6">
          <div>
            <span className="inline-flex h-[26px] items-center gap-1.5 rounded-pill bg-white px-2.5 text-[12px] font-bold text-ink">
              <Star className="size-3.5" strokeWidth={1.8} aria-hidden /> Kurator tanlovi · Haftaning dizayneri
            </span>
            {dow ? (
              <>
                <h2 id="dow-h" className="mt-3 text-[30px] italic leading-tight">
                  <Link href={`/d/${dow.profile.handle}`} className="hover:underline">
                    &ldquo;{dow.profile.full_name}&rdquo;
                  </Link>
                </h2>
                <p className="mt-1 text-[13.5px] text-white/85">
                  {dow.profile.city}
                  {dow.saves ? ` · bu hafta ${dow.saves} marta saqlandi` : ""}
                  {dow.views ? ` · ${dow.views} ko'rish` : ""}
                </p>
              </>
            ) : (
              <h2 id="dow-h" className="mt-3 text-[30px] italic">
                &ldquo;Ikat reimagined&rdquo;
              </h2>
            )}
          </div>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex gap-2">
              {dow?.works.slice(0, 3).map((w) => (
                <Link key={w.id} href={`/w/${w.slug}`} aria-label={w.title} className="zoom-img block size-14 overflow-hidden rounded-[10px] ring-2 ring-white/70">
                  <Media src={w.cover_url} alt="" className="size-full" sizes="56px" />
                </Link>
              ))}
            </div>
            {dow && (
              <Link href={`/d/${dow.profile.handle}`} className="btn-lift inline-flex h-[38px] items-center gap-2 rounded-[11px] bg-white px-4 text-[13.5px] font-bold text-ink">
                Kolleksiyani ko&apos;rish <ArrowRight className="size-4" strokeWidth={1.8} aria-hidden />
              </Link>
            )}
          </div>
        </div>
      </section>
      <section className="aibox flex flex-col justify-between gap-4 p-6" aria-labelledby="ai-rec-h">
        <div>
          <p className="flex items-center gap-2 text-[13px] font-bold text-violet-2">
            <Spark className="size-[15px] text-violet" /> AI tavsiyasi
          </p>
          <h2 id="ai-rec-h" className="mt-2.5 text-[22px] leading-snug">
            Sizning didingizga mos {n} dizayner tayyor
          </h2>
          {c.newGraduates.length > 0 && <p className="mt-1 text-[12.5px] text-grey-1">Yangi bitiruvchilar: {c.newGraduates.slice(0, 3).map((g) => g.full_name.split(" ")[0]).join(", ")}</p>}
        </div>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center">
            {people.map((p) => (
              <span key={p.id} className="-ml-2 rounded-full ring-2 ring-white first:ml-0">
                <Face name={p.full_name} src={p.avatar_url} size={32} />
              </span>
            ))}
            {n > people.length && <span className="-ml-2 grid h-7 place-items-center rounded-full bg-white px-2 text-[11.5px] font-bold text-grey-1 ring-2 ring-white">+{n - people.length}</span>}
          </div>
          <button type="button" onClick={onDesigners} className="btn-violet btn-lift h-[38px] rounded-[11px] bg-violet px-4 text-[13.5px] font-bold text-white">
            Ko&apos;rish
          </button>
        </div>
      </section>
    </div>
  );
}

export function Katalog({
  initial,
  savedIds,
  signedIn,
  curated,
  stats,
  initialQuery = "",
}: {
  initial: WorkCardDTO[];
  savedIds: string[];
  signedIn: boolean;
  curated: Curated;
  stats?: { works: number; designers: number };
  initialQuery?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [filters, setFilters] = useState<Filters>({});
  const [mode, setMode] = useState<"works" | "designers">("works");
  const [sort, setSort] = useState<Sort>(signedIn ? "for_me" : "new");
  const [works, setWorks] = useState<ScoredWork[]>(initial);
  const [designers, setDesigners] = useState<DesignerMatch[]>([]);
  const [saved, setSaved] = useState(new Set(savedIds));
  const [understood, setUnderstood] = useState<Understood | null>(null);
  const [shown, setShown] = useState(PAGE);
  const [advanced, setAdvanced] = useState(false);
  const [pending, start] = useTransition();
  const [focused, setFocused] = useState(false);
  const typed = useTypewriter(!query && !focused);

  function search(opts: { q?: string; f?: Filters; m?: typeof mode; s?: Sort; override?: Understood | null } = {}) {
    const q = opts.q ?? query;
    const f = opts.f ?? filters;
    const m = opts.m ?? mode;
    const s = opts.s ?? sort;
    setShown(PAGE);
    start(async () => {
      const res = await apiFetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query_uz: q, filters: f, mode: m, sort: s, ...(opts.override ? { parsed_override: opts.override } : {}) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return toast.error(data.error?.message_uz ?? "Qidiruv ishlamadi. Qaytadan urinib ko'ring.");
      if (m === "designers") setDesigners(data.designers);
      else setWorks(data.works);
      setUnderstood(q || opts.override ? data.understood : null);
    });
  }

  // first load: the URL query (top bar search) or the personal "Tavsiya etilgan" order
  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    if (initialQuery || signedIn) search({ q: initialQuery });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // top bar search while already on /katalog
  const lastQ = useRef(initialQuery);
  useEffect(() => {
    if (initialQuery === lastQ.current) return;
    lastQ.current = initialQuery;
    setQuery(initialQuery);
    search({ q: initialQuery });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  function toggle<K extends keyof Filters>(key: K, value: Filters[K] | string | number) {
    const next: Filters = { ...filters };
    if (key === "city") {
      const cur = next.city ?? [];
      const v = String(value);
      next.city = cur.includes(v) ? cur.filter((c) => c !== v) : [...cur, v];
    } else {
      (next as Record<string, unknown>)[key] = next[key] === value ? undefined : value;
    }
    setFilters(next);
    search({ f: next });
  }

  function removeUnderstood(kind: "kw" | "city", value: string) {
    if (!understood) return;
    const next: Understood =
      kind === "kw"
        ? { ...understood, keywords_en: understood.keywords_en.filter((k) => k !== value) }
        : { ...understood, filters: { ...understood.filters, city: (understood.filters.city ?? []).filter((c) => c !== value) } };
    setUnderstood(next);
    search({ override: next });
  }

  async function save(w: ScoredWork) {
    if (!signedIn) return router.push("/kirish?next=/katalog");
    const on = !saved.has(w.id);
    setSaved((s) => {
      const n = new Set(s);
      if (on) n.add(w.id);
      else n.delete(w.id);
      return n;
    });
    const res = await apiFetch("/api/saves", { method: on ? "POST" : "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ work_id: w.id }) });
    if (!res.ok) toast.error("Saqlab bo'lmadi");
    else if (on) toast.success("Saqlandi");
  }

  const activeFilters = Object.values(filters).filter((v) => (Array.isArray(v) ? v.length : v)).length;
  const idle = !query && !understood && !activeFilters;
  const count = mode === "works" ? works.length : designers.length;
  const groups: { key: keyof Filters; label: string; items: { v: string | number; l: string; hex?: string }[] }[] = [
    { key: "garment_type", label: "Kategoriya", items: GARMENT_OPTIONS.map((g) => ({ v: g.en, l: g.uz })) },
    { key: "style", label: "Uslub", items: STYLES },
    { key: "fabric", label: "Material", items: [...FABRICS.map((f) => ({ v: f.en, l: f.uz })), { v: "cotton", l: "Paxta" }, { v: "wool", l: "Jun" }] },
    { key: "color", label: "Rang", items: COLOR_FAMILIES.map((c) => ({ v: c.v, l: c.l, hex: c.hex })) },
    { key: "season", label: "Mavsum", items: SEASONS.map((s) => ({ v: s.en, l: s.uz[0].toUpperCase() + s.uz.slice(1) })) },
    { key: "city", label: "Joylashuv", items: CITIES.map((c) => ({ v: c, l: c })) },
  ];
  const isOn = (key: keyof Filters) => (v: string | number) => {
    const cur = filters[key];
    return Array.isArray(cur) ? cur.includes(String(v)) : cur === v;
  };
  const visible = works.slice(0, shown);

  return (
    <div className="page-rise flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Breadcrumbs items={[{ label: "Katalog" }]} />
          <h1 className="mt-1 text-[38px] leading-[1.1] md:text-[44px]">Katalog</h1>
          <p className="mt-1.5 text-[15px] text-grey-1">Yosh dizaynerlar, noyob kolleksiyalar va ilhomlantiruvchi moda loyihalari bir joyda.</p>
        </div>
        <SegmentedControl
          label="Ko'rinish"
          value={mode}
          onChange={(m) => {
            setMode(m);
            search({ m });
          }}
          options={[
            { value: "works", label: "Loyihalar" },
            { value: "designers", label: "Dizaynerlar" },
          ]}
          className="w-[236px]"
        />
      </header>

      <div className="space-y-3">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            search();
          }}
          className="flex items-center gap-3 rounded-[16px] border border-violet-line bg-white py-2 pl-4 pr-2 shadow-[0_0_0_4px_rgba(238,232,250,.6)] transition-shadow focus-within:shadow-[0_0_0_5px_var(--color-violet-soft)]"
        >
          <Spark className="size-5 text-violet" />
          <input
            aria-label="AI qidiruv"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={focused ? "Dizayner, ish yoki uslubni so'z bilan yozing…" : typed}
            className="h-10 min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-grey-1"
          />
          <span className="hidden size-9 place-items-center rounded-[10px] text-grey-1 sm:grid" title="Rasm bilan qidirish — tez orada" aria-hidden>
            <ImageIcon className="size-[18px]" strokeWidth={1.7} />
          </span>
          <button type="submit" className="btn-violet btn-lift inline-flex h-[42px] items-center gap-2 rounded-[12px] bg-violet px-[18px] text-[14px] font-bold text-white" disabled={pending}>
            <Spark className="size-4" spin={pending} /> AI bilan qidirish
          </button>
        </form>
        <div className="scrollbar-none flex items-center gap-2 overflow-x-auto">
          <span className="shrink-0 text-[12.5px] text-grey-1">Mashhur so&apos;rovlar:</span>
          {POPULAR.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setQuery(p);
                search({ q: p });
              }}
              className={cn("shrink-0 rounded-pill px-3 py-1 text-[12.5px] font-semibold transition-colors", query === p ? "bg-violet text-white" : "bg-violet-soft text-violet-2 hover:bg-[#e4dbf7]")}
            >
              {p}
            </button>
          ))}
        </div>
        {understood && (
          <div className="flex flex-wrap items-center gap-2" aria-live="polite" data-testid="understood">
            <span className="inline-flex items-center gap-1.5 text-[13.5px]">
              <Spark className="size-3.5 text-violet" /> AI so&apos;rovingizga <strong>{count}</strong> ta mos {mode === "works" ? "ish" : "dizayner"} topdi
            </span>
            {understood.keywords_en.map((k) => (
              <span key={k} className="inline-flex h-7 items-center gap-1 rounded-pill bg-violet-soft pl-2.5 pr-1 text-[12.5px] font-semibold text-violet-2">
                {kwLabel(k)}
                <button type="button" aria-label={`"${kwLabel(k)}" ni olib tashlash`} onClick={() => removeUnderstood("kw", k)} className="rounded-full p-0.5 hover:bg-violet/10">
                  <X className="size-3" strokeWidth={2} />
                </button>
              </span>
            ))}
            {(understood.filters.city ?? []).map((c) => (
              <span key={c} className="inline-flex h-7 items-center gap-1 rounded-pill bg-violet-soft pl-2.5 pr-1 text-[12.5px] font-semibold text-violet-2">
                shahar: {c}
                <button type="button" aria-label={`"${c}" shahrini olib tashlash`} onClick={() => removeUnderstood("city", c)} className="rounded-full p-0.5 hover:bg-violet/10">
                  <X className="size-3" strokeWidth={2} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="relative z-20 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          aria-expanded={advanced}
          onClick={() => setAdvanced((a) => !a)}
          className="btn-lift inline-flex h-[38px] items-center gap-2 rounded-[11px] bg-obsidian px-4 text-[13.5px] font-bold text-white"
        >
          <SlidersHorizontal className="size-4" strokeWidth={1.8} aria-hidden /> Filtrlar
          {activeFilters > 0 && <span className="rounded-full bg-violet px-1.5 text-[11px]">{activeFilters}</span>}
        </button>
        {groups.map((g) => (
          <FilterMenu key={g.key} label={g.label} items={g.items} isOn={isOn(g.key)} onPick={(v) => toggle(g.key, v)} count={g.items.filter((it) => isOn(g.key)(it.v)).length} />
        ))}
        <label className="ml-auto inline-flex h-[34px] cursor-pointer items-center gap-2 rounded-pill bg-sage-soft px-3 text-[12.5px] font-bold text-sage-2">
          <input type="checkbox" className="peer sr-only" checked={!!filters.ready} onChange={() => toggle("ready", true)} />
          <span className="ready-dot size-[7px] rounded-full bg-sage" aria-hidden />
          Faqat ishga tayyorlar
          <span className="ml-0.5 flex h-4 w-7 items-center rounded-full bg-white px-0.5 transition-colors peer-checked:bg-sage peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-violet" aria-hidden>
            <span className={cn("size-3 rounded-full bg-sage transition-transform", filters.ready && "translate-x-3 bg-white")} />
          </span>
        </label>
      </div>
      {advanced && (
        <div className="rise ml-card flex flex-wrap items-center gap-2 p-4" role="group" aria-label="Tajriba">
          <span className="mr-1 text-[12.5px] font-bold text-grey-1">Tajriba:</span>
          {[2026, 2025, 2024].map((y) => (
            <button
              key={y}
              type="button"
              aria-pressed={filters.grad_year === y}
              onClick={() => toggle("grad_year", y)}
              className={cn("h-[30px] rounded-pill border px-3 text-[12.5px] font-semibold", filters.grad_year === y ? "border-violet bg-violet text-white" : "border-line bg-white hover:bg-ivory")}
            >
              {y}-bitiruvchi
            </button>
          ))}
          {activeFilters > 0 && (
            <button
              type="button"
              onClick={() => {
                setFilters({});
                search({ f: {} });
              }}
              className="ml-auto text-[12.5px] font-bold text-terracotta-2 hover:underline"
            >
              Filtrlarni tozalash
            </button>
          )}
        </div>
      )}

      {idle && mode === "works" && (
        <CuratedBlocks
          c={curated}
          total={stats?.designers ?? 12}
          onDesigners={() => {
            setMode("designers");
            search({ m: "designers" });
          }}
        />
      )}

      {mode === "works" && (
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line">
          <div className="scrollbar-none -mb-px flex gap-1.5 overflow-x-auto" role="group" aria-label="Saralash">
            {SORTS.filter((s) => s.v !== "for_me" || signedIn).map((s) => (
              <button
                key={s.v}
                type="button"
                aria-pressed={sort === s.v}
                onClick={() => {
                  setSort(s.v);
                  search({ s: s.v });
                }}
                className={cn("shrink-0 border-b-2 px-3.5 py-2.5 text-[14px] transition-colors", sort === s.v ? "border-violet font-bold text-ink" : "border-transparent font-semibold text-grey-1 hover:text-ink")}
              >
                {s.l}
                {sort === s.v && <span className="ml-1 font-bold text-violet">{count}</span>}
              </button>
            ))}
          </div>
          <span className="pb-2.5 text-[13.5px] text-grey-1">{stats ? `${stats.works} ta ish · ${stats.designers} dizayner` : `${count} ta ish`}</span>
        </div>
      )}

      <div className={cn("transition-opacity duration-300", pending && "opacity-60")} aria-busy={pending}>
        {mode === "designers" ? (
          pending && !designers.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="skeleton h-[250px] rounded-card" />
              ))}
            </div>
          ) : designers.length ? (
            <div className="stagger grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3" data-testid="designer-grid">
              {designers.map((m) => (
                <DesignerCard key={m.designer.id} d={m.designer} works={m.works} score={m.browse ? null : m.score} why={m.why_uz} />
              ))}
            </div>
          ) : (
            <EmptyState title="Dizaynerlarni so'z bilan toping" text="Masalan: “Samarqanddagi ikat bo'yicha ishga tayyor dizayner” — AI mos dizaynerlarni ishlari bo'yicha topadi." image="/media/hero/katalog.webp" />
          )
        ) : pending && !works.length ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <WorkTileSkeleton key={i} />
            ))}
          </div>
        ) : works.length ? (
          <>
            <div className="stagger grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-4" data-testid="katalog-grid">
              {visible.map((w) => (
                <WorkTile key={w.id} work={w} saved={saved.has(w.id)} onSave={() => save(w)} />
              ))}
            </div>
            {works.length > shown && (
              <div className="mt-6 flex justify-center">
                <button type="button" onClick={() => setShown((n) => n + 12)} className="btn-lift inline-flex h-[42px] items-center gap-2 rounded-button border border-line bg-white px-5 text-[14px] font-bold">
                  Ko&apos;proq yuklash <span className="text-grey-2">({works.length - shown})</span>
                </button>
              </div>
            )}
          </>
        ) : (
          <EmptyState
            title="Hech narsa topilmadi"
            text="So'rovni soddaroq yozib ko'ring yoki filtrlarni olib tashlang."
            image="/media/moodboard/2.webp"
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setFilters({});
                  search({ q: "", f: {} });
                }}
                className="btn-lift h-[42px] rounded-button bg-obsidian px-5 text-[14px] font-bold text-white"
              >
                Hammasini ko&apos;rsatish
              </button>
            }
          />
        )}
      </div>
    </div>
  );
}
