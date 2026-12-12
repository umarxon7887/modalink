/** "AI narx taklif qiladi" (spec §4.3, 2-navbat): market baseline from real prices on the platform. */
export interface PriceRef {
  title: string;
  price_from: number | null;
  price_to: number | null;
  days: number | null;
}

export interface PriceSuggestion {
  price_from: number;
  price_to: number;
  days: number;
  basis_count: number;
}

const STOP = new Set(["va", "uchun", "bilan", "dan", "gacha", "bir", "ta"]);
const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9'ʻ’\s-]/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/(lar|ni|ga|da|dan)$/u, ""))
    .filter((w) => w.length > 2 && !STOP.has(w));

const quantile = (xs: number[], q: number) => {
  const s = [...xs].sort((a, b) => a - b);
  const i = (s.length - 1) * q;
  const lo = Math.floor(i);
  return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo);
};
const round100k = (n: number) => Math.max(100_000, Math.round(n / 100_000) * 100_000);

/** Similar services (shared words) first; fall back to all prices. Range = 25th–75th percentile of midpoints. */
export function marketBaseline(title: string, refs: PriceRef[], defaults = { price: 1_500_000, days: 7 }): PriceSuggestion {
  const priced = refs.filter((r) => r.price_from || r.price_to);
  const t = new Set(words(title));
  const similar = priced.filter((r) => words(r.title).some((w) => t.has(w)));
  const pool = similar.length >= 2 ? similar : priced;
  if (!pool.length) return { price_from: round100k(defaults.price * 0.8), price_to: round100k(defaults.price * 1.2), days: defaults.days, basis_count: 0 };
  const mids = pool.map((r) => ((r.price_from ?? r.price_to)! + (r.price_to ?? r.price_from)!) / 2);
  const days = pool.map((r) => r.days).filter((d): d is number => !!d);
  let from = round100k(quantile(mids, 0.25));
  let to = round100k(quantile(mids, 0.75));
  if (to <= from) to = round100k(from * 1.3);
  if (from > to) [from, to] = [to, from];
  return { price_from: from, price_to: to, days: days.length ? Math.round(quantile(days, 0.5)) : defaults.days, basis_count: pool.length };
}
