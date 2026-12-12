import { describe, expect, it } from "vitest";
import { marketBaseline } from "@/lib/price-suggest";

const refs = [
  { title: "Eskizdan tech packgacha", price_from: 1_500_000, price_to: 2_000_000, days: 5 },
  { title: "Tech pack tayyorlash", price_from: 1_000_000, price_to: 1_400_000, days: 4 },
  { title: "Kapsula kolleksiya", price_from: 6_000_000, price_to: 9_000_000, days: 30 },
  { title: "Lekalo va tech pack", price_from: 1_800_000, price_to: 2_400_000, days: 6 },
];

describe("AI price baseline", () => {
  it("uses similar services and returns a rounded range", () => {
    const s = marketBaseline("Tech pack", refs);
    expect(s.basis_count).toBe(3);
    expect(s.price_from).toBeGreaterThanOrEqual(1_000_000);
    expect(s.price_to).toBeLessThan(6_000_000);
    expect(s.price_from % 100_000).toBe(0);
    expect(s.price_to).toBeGreaterThan(s.price_from);
    expect(s.days).toBe(5);
  });
  it("falls back to defaults with no market data", () => {
    expect(marketBaseline("Nimadir", [])).toMatchObject({ basis_count: 0, days: 7 });
  });
});
