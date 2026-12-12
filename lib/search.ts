import type { Tags } from "@/lib/schemas/analyze";

export interface SearchFilters {
  garment_type?: string;
  style?: string;
  city?: string[];
  season?: string;
}

export interface Searchable {
  id: string;
  tags: Tags | null;
  title?: string | null;
  city?: string | null;
  published_at: string | null;
}

/** Text embedded at publish time (spec §4.2): keywords + style + garment_type + fabric, English only. */
export function embeddingText(tags: Tags): string {
  return [...tags.keywords, ...tags.style, tags.garment_type, ...tags.fabric, ...tags.season, ...tags.colors.map((c) => c.name_en)]
    .join(", ")
    .slice(0, 1500);
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s-]/g, " ");

function tokens(s: string): string[] {
  return norm(s).split(/\s+/).filter((t) => t.length > 2).map(stem);
}

function stem(t: string): string {
  if (t === "minimalism" || t === "minimal" || t === "minimalist" || t === "minimalistic") return "minimal";
  if (t.endsWith("es") && t.length > 4) return t.slice(0, -2);
  if (t.endsWith("s") && t.length > 3) return t.slice(0, -1);
  return t;
}

export function matchesFilters(w: Searchable, f: SearchFilters): boolean {
  if (!w.tags) return false;
  if (f.garment_type && !w.tags.garment_type.toLowerCase().includes(f.garment_type.toLowerCase())) return false;
  if (f.style && !w.tags.style.some((s) => stem(s.toLowerCase()) === stem(f.style!.toLowerCase()))) return false;
  if (f.season && !w.tags.season.map((s) => s.toLowerCase()).includes(f.season.toLowerCase())) return false;
  if (f.city?.length && !(w.city && f.city.map((c) => c.toLowerCase()).includes(w.city.toLowerCase()))) return false;
  return true;
}

/**
 * Lexical relevance: share of query keyword tokens present in the work's tag text.
 * Used by the local store and as the no-embedding fallback ("faqat teglar bo'yicha").
 * Ties go to the newest work, so a just-published piece surfaces first.
 */
export function scoreWork(w: Searchable, keywordsEn: string[]): number {
  if (!w.tags) return 0;
  const q = new Set(keywordsEn.flatMap(tokens));
  if (!q.size) return 0;
  const doc = new Set(tokens(embeddingText(w.tags) + " " + (w.title ?? "")));
  let hit = 0;
  for (const t of q) if (doc.has(t)) hit++;
  return hit / q.size;
}

export function rankWorks<T extends Searchable>(works: T[], keywordsEn: string[], filters: SearchFilters, limit = 48): T[] {
  const filtered = works.filter((w) => matchesFilters(w, filters));
  const scored = filtered.map((w) => ({ w, s: keywordsEn.length ? scoreWork(w, keywordsEn) : 1 }));
  return scored
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || (b.w.published_at ?? "").localeCompare(a.w.published_at ?? ""))
    .slice(0, limit)
    .map((x) => x.w);
}
