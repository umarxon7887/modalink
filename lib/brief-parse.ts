/** Deterministic Uzbek request parsing used by DEMO_MODE briefs and as a sanity check (pure, tested). */

export function parseBudgetUzs(text: string): number | null {
  const t = text.toLowerCase().replace(/,/g, ".");
  const mln = t.match(/(\d+(?:\.\d+)?)\s*(mln|million|млн)/);
  if (mln) return Math.round(parseFloat(mln[1]) * 1_000_000);
  const ming = t.match(/(\d+(?:\.\d+)?)\s*(ming|минг)/);
  if (ming) return Math.round(parseFloat(ming[1]) * 1_000);
  const som = t.match(/(\d[\d\s]{3,})\s*so'?m/);
  if (som) return parseInt(som[1].replace(/\s/g, ""), 10);
  return null;
}

export function parseDeadline(text: string, today: Date): string | null {
  const t = text.toLowerCase();
  const add = (days: number) => new Date(today.getTime() + days * 86400_000).toISOString().slice(0, 10);
  const m = t.match(/(\d+|bir|ikki|uch|to'rt|besh)\s*(hafta|kun|oy)/);
  if (!m) return null;
  const words: Record<string, number> = { bir: 1, ikki: 2, uch: 3, "to'rt": 4, besh: 5 };
  const n = words[m[1]] ?? parseInt(m[1], 10);
  return add(m[2] === "hafta" ? n * 7 : m[2] === "oy" ? n * 30 : n);
}

export function parseCount(text: string): number | null {
  const m = text.match(/(\d+)\s*ta\b/);
  return m ? parseInt(m[1], 10) : null;
}

/** Deterministic (server = client) money label: "3 mln so'm", "1,5 mln so'm", "500 000 so'm". */
export function formatUzs(n: number | null | undefined): string {
  if (n == null) return "—";
  if (n >= 1_000_000) {
    const m = Math.round((n / 1_000_000) * 10) / 10;
    return `${String(m).replace(".", ",")} mln so'm`;
  }
  return `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} so'm`;
}
