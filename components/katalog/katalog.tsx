"use client";
import { apiFetch } from "@/lib/api-client";
import { COLOR_FAMILIES } from "@/lib/color-family";
import { Bookmark, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { MatchBadge, WhyFit } from "@/components/platform/match";
import { Avatar, Chip, SegmentedControl } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import type { WorkCardDTO } from "@/lib/data/types";
import type { Curated } from "@/lib/katalog";
import type { DesignerMatch } from "@/lib/match-service";
import { CITIES, FABRICS, GARMENT_OPTIONS, SEASONS, STYLE_CHIPS } from "@/lib/tags-dict";
import { cn } from "@/lib/utils";

type Filters = { garment_type?: string; style?: string; city?: string[]; season?: string; fabric?: string; color?: string; grad_year?: number; ready?: boolean };
type ScoredWork = WorkCardDTO & { score?: number | null; why_uz?: string | null };
type Understood = { keywords_en: string[]; filters: Filters };

const ASPECTS = ["aspect-square", "aspect-[4/5]", "aspect-[3/4]", "aspect-[5/6]"];
const aspectFor = (id: string) => ASPECTS[parseInt(id.replace(/-/g, "").slice(0, 6), 16) % ASPECTS.length];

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

function WorkResultCard({ work, saved, onSave }: { work: ScoredWork; saved: boolean; onSave: () => void }) {
  return (
    <div className="group relative mb-4 break-inside-avoid">
      <Link href={`/w/${work.slug}`} className="block overflow-hidden rounded-card bg-surface shadow-card transition-shadow hover:shadow-pop focus-visible:shadow-pop">
        <div className={cn("relative overflow-hidden bg-canvas", aspectFor(work.id))}>
          {work.cover_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={work.cover_url} alt={work.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
          )}
          {work.why_uz && (
            <span
              className="absolute inset-x-2 bottom-2 rounded-[10px] bg-surface px-2.5 py-1.5 text-footnote text-ink opacity-0 shadow-card transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
              data-testid="why"
            >
              <span className="font-semibold text-ai">Nega mos: </span>
              {work.why_uz}
            </span>
          )}
        </div>
        <div className="px-3 py-2.5">
          <p className="truncate text-subhead font-semibold">{work.title}</p>
          <p className="truncate text-footnote text-muted">
            {work.owner?.full_name}
            {work.owner?.city ? ` · ${work.owner.city}` : ""}
          </p>
        </div>
      </Link>
      {work.score != null && <MatchBadge score={work.score} className="pointer-events-none absolute left-2.5 top-2.5" />}
      <button
        type="button"
        onClick={onSave}
        aria-pressed={saved}
        aria-label={saved ? "Saqlanganlardan olib tashlash" : "Saqlash"}
        className={cn(
          "pressable absolute right-2.5 top-2.5 inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-footnote font-semibold shadow-card transition-opacity",
          saved ? "bg-ink text-white opacity-100" : "bg-surface text-ink opacity-0 focus-visible:opacity-100 group-hover:opacity-100",
        )}
      >
        <Bookmark className={cn("size-4", saved && "fill-white")} strokeWidth={1.75} aria-hidden />
        {saved ? "Saqlangan" : "Saqlash"}
      </button>
    </div>
  );
}

function DesignerResultCard({ m }: { m: DesignerMatch }) {
  return (
    <article className="flex h-full flex-col rounded-card bg-surface p-4 shadow-card" data-testid="designer-card">
      <div className="flex items-start gap-3">
        <Avatar name={m.designer.full_name} src={m.designer.avatar_url} size={44} />
        <div className="min-w-0 flex-1">
          <Link href={`/d/${m.designer.handle}`} className="block truncate text-headline hover:underline">
            {m.designer.full_name}
          </Link>
          <p className="truncate text-footnote text-muted">
            {m.designer.city}
            {m.designer.grad_year ? ` · ${m.designer.grad_year}-bitiruvchi` : ""}
          </p>
        </div>
        <MatchBadge score={m.score} />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {m.works.slice(0, 3).map((w) => (
          <Link key={w.id} href={`/w/${w.slug}`} className="overflow-hidden rounded-[10px] bg-canvas" aria-label={w.title}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={w.cover_url ?? ""} alt="" className="aspect-square w-full object-cover" loading="lazy" />
          </Link>
        ))}
      </div>
      {m.why_uz && <WhyFit text={m.why_uz} className="mt-auto pt-2" />}
    </article>
  );
}

function CuratedBlocks({ c }: { c: Curated }) {
  return (
    <div className="mt-6 grid items-stretch gap-4 lg:grid-cols-[2fr_1fr]" data-testid="curated">
      {c.designerOfWeek && (
        <section aria-labelledby="dow-h" className="flex flex-col rounded-card bg-ink p-6 text-white">
          <p className="text-footnote font-medium text-white/85">Haftaning dizayneri</p>
          <div className="mt-2 flex items-center gap-3">
            <Avatar name={c.designerOfWeek.profile.full_name} src={c.designerOfWeek.profile.avatar_url} size={48} />
            <div className="min-w-0">
              <h2 id="dow-h" className="truncate text-title2">
                <Link href={`/d/${c.designerOfWeek.profile.handle}`} className="hover:underline">
                  {c.designerOfWeek.profile.full_name}
                </Link>
              </h2>
              <p className="truncate text-footnote text-white/85">
                {c.designerOfWeek.profile.city}
                {c.designerOfWeek.saves ? ` · bu hafta ${c.designerOfWeek.saves} marta saqlandi` : ""}
                {c.designerOfWeek.views ? ` · ${c.designerOfWeek.views} ko'rish` : ""}
              </p>
            </div>
          </div>
          <div className="mt-4 grid flex-1 grid-cols-3 gap-2">
            {c.designerOfWeek.works.map((w) => (
              <Link key={w.id} href={`/w/${w.slug}`} className="overflow-hidden rounded-[12px] bg-white/10" aria-label={w.title}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={w.cover_url ?? ""} alt="" className="aspect-square h-full w-full object-cover" />
              </Link>
            ))}
          </div>
        </section>
      )}
      <section aria-labelledby="grads-h" className="flex flex-col rounded-card bg-surface p-5 shadow-card">
        <h2 id="grads-h" className="text-headline">Yangi bitiruvchilar</h2>
        <ul className="mt-3 flex flex-1 flex-col gap-2.5">
          {c.newGraduates.map((g) => (
            <li key={g.id} className="flex items-center gap-2.5">
              <Avatar name={g.full_name} src={g.avatar_url} size={32} />
              <div className="min-w-0 flex-1">
                <Link href={`/d/${g.handle}`} className="block truncate text-subhead font-medium hover:underline">
                  {g.full_name}
                </Link>
                <p className="truncate text-footnote text-muted">
                  {g.city}
                  {g.grad_year ? ` · ${g.grad_year}` : ""}
                </p>
              </div>
              {g.open_to.length > 0 && <span className="size-2 shrink-0 rounded-full bg-success" role="img" aria-label="Ishga tayyor" />}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function Katalog({ initial, savedIds, signedIn, curated }: { initial: WorkCardDTO[]; savedIds: string[]; signedIn: boolean; curated: Curated }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>({});
  const [mode, setMode] = useState<"works" | "designers">("works");
  const [sort, setSort] = useState<"new" | "popular" | "for_me">("new");
  const [works, setWorks] = useState<ScoredWork[]>(initial);
  const [designers, setDesigners] = useState<DesignerMatch[]>([]);
  const [saved, setSaved] = useState(new Set(savedIds));
  const [understood, setUnderstood] = useState<Understood | null>(null);
  const [pending, start] = useTransition();

  function search(opts: { q?: string; f?: Filters; m?: typeof mode; s?: typeof sort; override?: Understood | null } = {}) {
    const q = opts.q ?? query;
    const f = opts.f ?? filters;
    const m = opts.m ?? mode;
    const s = opts.s ?? sort;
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

  const idle = !query && !understood && !Object.values(filters).some((v) => (Array.isArray(v) ? v.length : v));
  const count = mode === "works" ? works.length : designers.length;
  const groups: { key: keyof Filters; label: string; items: { v: string | number; l: string; hex?: string }[] }[] = [
    { key: "style", label: "Uslub", items: STYLE_CHIPS.map((s) => ({ v: s.en, l: s.uz })) },
    { key: "garment_type", label: "Kiyim turi", items: GARMENT_OPTIONS.map((g) => ({ v: g.en, l: g.uz })) },
    { key: "fabric", label: "Mato", items: FABRICS.map((f) => ({ v: f.en, l: f.uz })) },
    { key: "color", label: "Rang", items: COLOR_FAMILIES.map((c) => ({ v: c.v, l: c.l, hex: c.hex })) },
    { key: "city", label: "Shahar", items: CITIES.slice(0, 6).map((c) => ({ v: c, l: c })) },
    { key: "season", label: "Mavsum", items: SEASONS.map((s) => ({ v: s.en, l: s.uz[0].toUpperCase() + s.uz.slice(1) })) },
    { key: "grad_year", label: "Tajriba", items: [2026, 2025, 2024].map((y) => ({ v: y, l: `${y}-bitiruvchi` })) },
  ];

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-6">
      <h1 className="text-large-title">Katalog</h1>
      <p className="mt-1 text-body text-muted">Yosh dizaynerlarning ishlari. Tabiiy tilda qidiring — AI tushunadi va nega mosligini aytadi.</p>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          search();
        }}
        className="mt-6 flex items-center gap-2 rounded-full border border-separator bg-surface py-1.5 pl-4 pr-1.5 shadow-card focus-within:border-ai"
      >
        <Sparkles className="size-5 shrink-0 text-ai" strokeWidth={1.75} aria-hidden />
        <input
          aria-label="AI qidiruv"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nima qidiryapsiz? Masalan: Samarqanddagi etno uslubli yozgi ko'ylak"
          className="h-10 min-w-0 flex-1 bg-transparent text-callout focus:outline-none"
        />
        <button type="submit" className="pressable inline-flex h-10 items-center gap-1.5 rounded-full bg-ai px-4 text-subhead font-semibold text-white" disabled={pending}>
          <Sparkles className="size-4" strokeWidth={1.75} aria-hidden /> AI bilan qidirish
        </button>
      </form>

      {understood && (
        <div className="mt-3 flex flex-wrap items-center gap-2" aria-live="polite" data-testid="understood">
          <span className="text-subhead">
            AI so&apos;rovingizga <strong>{count}</strong> ta mos {mode === "works" ? "ish" : "dizayner"} topdi
          </span>
          {understood.keywords_en.map((k) => (
            <span key={k} className="inline-flex h-7 items-center gap-1 rounded-full bg-ai-soft pl-2.5 pr-1 text-footnote font-medium text-ai">
              {kwLabel(k)}
              <button type="button" aria-label={`"${kwLabel(k)}" ni olib tashlash`} onClick={() => removeUnderstood("kw", k)} className="rounded-full p-0.5 hover:bg-ai/10">
                <X className="size-3" strokeWidth={2} />
              </button>
            </span>
          ))}
          {(understood.filters.city ?? []).map((c) => (
            <span key={c} className="inline-flex h-7 items-center gap-1 rounded-full bg-ai-soft pl-2.5 pr-1 text-footnote font-medium text-ai">
              shahar: {c}
              <button type="button" aria-label={`"${c}" shahrini olib tashlash`} onClick={() => removeUnderstood("city", c)} className="rounded-full p-0.5 hover:bg-ai/10">
                <X className="size-3" strokeWidth={2} />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          label="Ko'rinish"
          value={mode}
          onChange={(m) => {
            setMode(m);
            search({ m });
          }}
          options={[
            { value: "works", label: "Ishlar" },
            { value: "designers", label: "Dizaynerlar" },
          ]}
          className="w-60"
        />
        <div className="flex items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-subhead">
            <input type="checkbox" className="size-4 accent-ink" checked={!!filters.ready} onChange={() => toggle("ready", true)} />
            <span className="size-2 rounded-full bg-success" aria-hidden /> Faqat ishga tayyorlar
          </label>
          <select
            aria-label="Saralash"
            value={sort}
            onChange={(e) => {
              const s = e.target.value as typeof sort;
              setSort(s);
              search({ s });
            }}
            className="h-9 rounded-input border border-separator bg-surface px-2 text-subhead"
          >
            <option value="new">Yangi</option>
            <option value="popular">Mashhur</option>
            <option value="for_me">AI: menga mos</option>
          </select>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {groups.map((g) => (
          <div key={g.key} className="flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label={g.label}>
            <span className="w-24 shrink-0 text-footnote text-muted">{g.label}</span>
            {g.items.map((it) => {
              const cur = filters[g.key];
              const on = Array.isArray(cur) ? cur.includes(String(it.v)) : cur === it.v;
              return (
                <Chip key={String(it.v)} selected={on} onClick={() => toggle(g.key, it.v)} className="shrink-0">
                  {it.hex && <span aria-hidden className="mr-1 inline-block size-3 rounded-full border border-black/15 align-[-1px]" style={{ background: it.hex }} />}
                  {it.l}
                </Chip>
              );
            })}
          </div>
        ))}
      </div>

      {idle && mode === "works" && <CuratedBlocks c={curated} />}

      <div className={cn("mt-6 transition-opacity", pending && "opacity-50")} aria-busy={pending}>
        {mode === "designers" ? (
          designers.length ? (
            <div className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3" data-testid="designer-grid">
              {designers.map((m) => (
                <DesignerResultCard key={m.designer.id} m={m} />
              ))}
            </div>
          ) : (
            <p className="rounded-card bg-surface px-6 py-16 text-center text-subhead text-muted shadow-card">So&apos;rov yozing — AI mos dizaynerlarni ishlari bo&apos;yicha topadi.</p>
          )
        ) : works.length ? (
          <div className="columns-2 gap-4 md:columns-3 lg:columns-4 xl:columns-5" data-testid="katalog-grid">
            {works.map((w) => (
              <WorkResultCard key={w.id} work={w} saved={saved.has(w.id)} onSave={() => save(w)} />
            ))}
          </div>
        ) : (
          <div className="rounded-card bg-surface px-6 py-16 text-center shadow-card">
            <p className="text-headline">Hech narsa topilmadi</p>
            <p className="mt-1 text-subhead text-muted">So&apos;rovni soddaroq yozing yoki filtrlarni olib tashlang.</p>
          </div>
        )}
      </div>
    </div>
  );
}
