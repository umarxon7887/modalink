import { describe, expect, it } from "vitest";
import { consume, creditsLeft, DAILY_LIMIT, todayIso } from "@/lib/credits";
import { analyzeLook } from "@/lib/demo-art/analyze";
import { DEMO_LOOK, SEED_WORKS } from "@/lib/demo-art/seed-data";
import { buildVariantPalettes, PALETTES } from "@/lib/palettes";
import { AnalyzeResult } from "@/lib/schemas/analyze";
import { rankWorks, scoreWork } from "@/lib/search";
import { isHandle, makeSlug } from "@/lib/slug";
import { computeStyleSummary } from "@/lib/style-summary";
import { cityFromText, uzToEnKeywords } from "@/lib/tags-dict";

const now = new Date("2026-12-12T10:00:00Z");

describe("credits", () => {
  it("resets on a new day", () => {
    expect(creditsLeft(15, "2026-12-11", now)).toBe(DAILY_LIMIT);
    expect(creditsLeft(15, todayIso(now), now)).toBe(5);
  });
  it("counts cost and flags the soft limit", () => {
    expect(consume(18, todayIso(now), 4, now)).toEqual({ credits_used_today: 22, credits_reset_at: todayIso(now), overLimit: true });
    expect(consume(18, "2026-01-01", 4, now).credits_used_today).toBe(4);
  });
  it("uses Tashkent midnight", () => {
    expect(todayIso(new Date("2026-12-12T19:30:00Z"))).toBe("2026-12-13");
  });
});

describe("palettes", () => {
  it("always returns 4 variants", () => {
    expect(buildVariantPalettes([])).toHaveLength(4);
    expect(buildVariantPalettes(["Pastel", "Milliy: ko'k-oltin"])).toHaveLength(4);
  });
  it("alternates the selected palettes and rotates the main colour", () => {
    const v = buildVariantPalettes(["Milliy: ko'k-oltin", "Pastel"]);
    expect(v.map((x) => x.name)).toEqual([PALETTES[4].name_en, "pastel", PALETTES[4].name_en, "pastel"]);
    expect(v[0].hex[0]).not.toBe(v[2].hex[0]);
  });
  it("accepts 1–3 custom HEX and drops invalid ones", () => {
    const v = buildVariantPalettes([], ["#112233", "nope", "#ABCDEF"]);
    expect(v[0]).toEqual({ name: "custom", hex: ["#112233", "#ABCDEF"] });
  });
});

describe("analysis schema", () => {
  it("demo analysis passes the spec §4.2 zod schema for every seed look", () => {
    for (const s of SEED_WORKS) expect(() => AnalyzeResult.parse(analyzeLook(s.look, s.meta))).not.toThrow();
    const demo = analyzeLook(DEMO_LOOK, { style: "minimalist" });
    expect(demo.tags.garment_type).toBe("dress");
    expect(demo.advice_uz.improvements.length).toBeGreaterThanOrEqual(2);
  });
  it("rejects malformed AI JSON", () => {
    expect(AnalyzeResult.safeParse({ tags: { style: "x" } }).success).toBe(false);
  });
});

describe("style summary", () => {
  it("top-3 styles add up to 100 and palette has ≤5 colours", () => {
    const works = SEED_WORKS.map((s) => analyzeLook(s.look, s.meta));
    const sum = computeStyleSummary(works);
    expect(sum.styles.length).toBe(3);
    expect(sum.styles.reduce((n, s) => n + s.share, 0)).toBe(100);
    expect(sum.palette.length).toBeLessThanOrEqual(5);
  });
  it("uses Uzbek labels", () => {
    const a = analyzeLook(DEMO_LOOK, { style: "minimalist" });
    expect(computeStyleSummary([a, a]).styles[0]).toEqual({ name: "minimalizm", share: 100 });
  });
  it("handles no works", () => {
    expect(computeStyleSummary([])).toEqual({ styles: [], palette: [] });
  });
});

describe("search", () => {
  const seed = SEED_WORKS.map((s, i) => ({
    id: `seed-${i}`,
    tags: analyzeLook(s.look, s.meta).tags,
    city: ["Toshkent", "Samarqand"][i % 2],
    published_at: new Date(Date.UTC(2026, 11, 1 + (i % 10))).toISOString(),
  }));
  const fresh = { id: "new", tags: analyzeLook(DEMO_LOOK, { style: "minimalist" }).tags, city: "Toshkent", published_at: "2026-12-12T12:00:00Z" };

  it("Uzbek query → English keywords and cities", () => {
    expect(uzToEnKeywords("yozgi minimalistik ko'ylak")).toEqual(expect.arrayContaining(["dress", "summer", "minimalist"]));
    expect(cityFromText("Samarqand yoki Toshkentdagi minimal yozgi ko'ylak")).toEqual(["Toshkent", "Samarqand"]);
  });
  it("the freshly published demo work is in the top 3 (spec §10)", () => {
    const kw = uzToEnKeywords("yozgi minimalistik ko'ylak");
    const top = rankWorks([...seed, fresh], kw, {}, 3).map((w) => w.id);
    expect(top).toContain("new");
  });
  it("city filter is OR over several cities", () => {
    const kw = uzToEnKeywords("Samarqand yoki Toshkentdagi minimal yozgi ko'ylak");
    const res = rankWorks([...seed, fresh], kw, { city: ["Toshkent", "Samarqand"] });
    expect(res[0].id).toBe("new");
  });
  it("scores zero for unrelated queries", () => {
    expect(scoreWork(fresh, ["winter", "boots"])).toBe(0);
  });
});

describe("slug & handle", () => {
  it("transliterates apostrophes and appends a short id", () => {
    expect(makeSlug("Yozgi zig'ir ko'ylak")).toMatch(/^yozgi-zigir-koylak-[a-z0-9]{6}$/);
    expect(makeSlug("!!!")).toMatch(/^ish-/);
  });
  it("validates handles", () => {
    expect(isHandle("malika-r")).toBe(true);
    expect(isHandle("A")).toBe(false);
  });
});
