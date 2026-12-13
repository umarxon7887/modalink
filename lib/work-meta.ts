/** Display helpers for design v2 work cards (client-safe, no server imports). */
import type { WorkCardDTO } from "@/lib/data/types";

export const WORK_KINDS = ["Kolleksiya", "Kapsula", "Lookbook", "AI render", "Eskiz", "Eksperiment"] as const;

type KindSource = Pick<WorkCardDTO, "tags_uz" | "story_version_ids">;

/** "Kolleksiya" / "AI render" … — the seed stores the kind as the first Uzbek keyword. */
export function workKind(w: KindSource): string {
  const k = w.tags_uz?.keywords.find((x) => (WORK_KINDS as readonly string[]).includes(x));
  if (k) return k;
  return (w.story_version_ids?.length ?? 0) > 1 ? "AI render" : "Eskiz";
}

/** Uzbek display tags without the kind keyword (Ikat, Atlas, Kapsula…). */
export function workTags(w: Pick<WorkCardDTO, "tags_uz">, max = 3): string[] {
  const t = w.tags_uz;
  if (!t) return [];
  const raw = [...t.keywords, ...t.fabric, ...t.style].filter((x) => x && !(WORK_KINDS as readonly string[]).includes(x));
  return [...new Set(raw.map((x) => x[0].toUpperCase() + x.slice(1)))].slice(0, max);
}

export const workYear = (w: Pick<WorkCardDTO, "published_at" | "created_at">) => new Date(w.published_at ?? w.created_at).getFullYear();

/** 1840 → "1.8K", 950 → "950" */
export function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}

/** "Bugun" / "Kecha" / "5 kun oldin" / "3 hafta oldin" */
export function daysAgoUz(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return "";
  const d = Math.floor((now - new Date(iso).getTime()) / 86400_000);
  if (d <= 0) return "Bugun";
  if (d === 1) return "Kecha";
  if (d < 14) return `${d} kun oldin`;
  if (d < 60) return `${Math.floor(d / 7)} hafta oldin`;
  return `${Math.floor(d / 30)} oy oldin`;
}

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
/** "12-yanvar" (Asia/Tashkent) */
export function dayMonthUz(iso: string | null | undefined): string {
  if (!iso) return "—";
  const t = new Date(new Date(iso).getTime() + 5 * 3600_000);
  if (Number.isNaN(t.getTime())) return "—";
  return `${t.getUTCDate()}-${MONTHS[t.getUTCMonth()]}`;
}
export const monthUz = (i: number) => MONTHS[i];

/** 120_000_000 → "120 mln so'm" */
export function somShort(n: number | null | undefined): string {
  if (n == null) return "Kelishiladi";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 ? 1 : 0).replace(/\.0$/, "")} mln so'm`;
  return `${n.toLocaleString("ru-RU").replace(/,/g, " ")} so'm`;
}
