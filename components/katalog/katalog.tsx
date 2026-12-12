"use client";
import { Bookmark, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Chip } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import type { WorkCardDTO } from "@/lib/data/types";
import { CITIES, GARMENT_OPTIONS, SEASONS, STYLE_CHIPS } from "@/lib/tags-dict";
import { cn } from "@/lib/utils";

type Filters = { garment_type?: string; style?: string; city?: string[]; season?: string };

const ASPECTS = ["aspect-square", "aspect-[4/5]", "aspect-[3/4]", "aspect-[5/6]"];
const aspectFor = (id: string) => ASPECTS[parseInt(id.replace(/-/g, "").slice(0, 6), 16) % ASPECTS.length];

function KatalogCard({ work, saved, onSave }: { work: WorkCardDTO; saved: boolean; onSave: () => void }) {
  return (
    <div className="group relative mb-4 break-inside-avoid">
      <Link href={`/w/${work.slug}`} className="block overflow-hidden rounded-card bg-surface shadow-card transition-shadow hover:shadow-pop">
        <div className={cn("overflow-hidden bg-canvas", aspectFor(work.id))}>
          {work.cover_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={work.cover_url} alt={work.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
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
      <button
        type="button"
        onClick={onSave}
        aria-pressed={saved}
        aria-label={saved ? "Saqlanganlardan olib tashlash" : "Saqlash"}
        className={cn(
          "pressable absolute right-2.5 top-2.5 inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-footnote font-semibold shadow-card transition-opacity",
          saved ? "bg-ink text-white opacity-100" : "bg-surface/95 text-ink opacity-0 focus-visible:opacity-100 group-hover:opacity-100",
        )}
      >
        <Bookmark className={cn("size-4", saved && "fill-white")} strokeWidth={1.75} aria-hidden />
        {saved ? "Saqlangan" : "Saqlash"}
      </button>
    </div>
  );
}

export function Katalog({ initial, savedIds, signedIn }: { initial: WorkCardDTO[]; savedIds: string[]; signedIn: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>({});
  const [works, setWorks] = useState(initial);
  const [saved, setSaved] = useState(new Set(savedIds));
  const [understood, setUnderstood] = useState<string[] | null>(null);
  const [pending, start] = useTransition();

  function search(q = query, f = filters) {
    start(async () => {
      const res = await fetch("/api/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query_uz: q, filters: f }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return toast.error(data.error?.message_uz ?? "Qidiruv ishlamadi. Qaytadan urinib ko'ring.");
      setWorks(data.works);
      setUnderstood(q ? data.parsed.keywords_en : null);
    });
  }

  function toggle<K extends keyof Filters>(key: K, value: string) {
    const next: Filters = { ...filters };
    if (key === "city") {
      const cur = next.city ?? [];
      next.city = cur.includes(value) ? cur.filter((c) => c !== value) : [...cur, value];
    } else {
      (next as Record<string, string | undefined>)[key] = next[key] === value ? undefined : value;
    }
    setFilters(next);
    search(query, next);
  }

  async function save(w: WorkCardDTO) {
    if (!signedIn) return router.push("/kirish?next=/katalog");
    const on = !saved.has(w.id);
    setSaved((s) => {
      const n = new Set(s);
      if (on) n.add(w.id);
      else n.delete(w.id);
      return n;
    });
    const res = await fetch("/api/saves", { method: on ? "POST" : "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ work_id: w.id }) });
    if (!res.ok) toast.error("Saqlab bo'lmadi");
    else if (on) toast.success("Saqlandi");
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-8 md:px-6">
      <h1 className="text-large-title">Katalog</h1>
      <p className="mt-1 text-body text-muted">Yosh dizaynerlarning ishlari. Tabiiy tilda qidiring — AI tushunadi.</p>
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
        <button type="submit" className="pressable inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-subhead font-semibold text-white" disabled={pending}>
          <Search className="size-4" strokeWidth={1.75} aria-hidden /> Qidirish
        </button>
      </form>
      {understood && understood.length > 0 && (
        <p className="mt-2 text-footnote text-ai" aria-live="polite">
          AI tushundi: {understood.join(", ")}
        </p>
      )}

      <div className="mt-5 space-y-2">
        {[
          { key: "garment_type" as const, label: "Kiyim turi", items: GARMENT_OPTIONS.map((g) => ({ v: g.en, l: g.uz })) },
          { key: "style" as const, label: "Uslub", items: STYLE_CHIPS.map((s) => ({ v: s.en, l: s.uz })) },
          { key: "city" as const, label: "Shahar", items: CITIES.slice(0, 6).map((c) => ({ v: c, l: c })) },
          { key: "season" as const, label: "Mavsum", items: SEASONS.map((s) => ({ v: s.en, l: s.uz[0].toUpperCase() + s.uz.slice(1) })) },
        ].map((g) => (
          <div key={g.key} className="flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label={g.label}>
            <span className="w-24 shrink-0 text-footnote text-muted">{g.label}</span>
            {g.items.map((it) => {
              const on = g.key === "city" ? (filters.city ?? []).includes(it.v) : filters[g.key] === it.v;
              return (
                <Chip key={it.v} selected={on} onClick={() => toggle(g.key, it.v)} className="shrink-0">
                  {it.l}
                </Chip>
              );
            })}
          </div>
        ))}
      </div>

      <div className={cn("mt-6 transition-opacity", pending && "opacity-50")} aria-busy={pending}>
        {works.length ? (
          <div className="columns-2 gap-4 md:columns-3 lg:columns-4 xl:columns-5" data-testid="katalog-grid">
            {works.map((w) => (
              <KatalogCard key={w.id} work={w} saved={saved.has(w.id)} onSave={() => save(w)} />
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
