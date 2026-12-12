import { describe, expect, it } from "vitest";
import { aggregate, applyAdjustment, designerScore, queryHash, rankCandidates, toPercent } from "@/lib/matching";

describe("matching formula (spec §5.1)", () => {
  it("weights 0.6 / 0.25 / 0.15", () => {
    expect(designerScore({ max_sim: 1, mean_top3: 1, open_bonus: 1 })).toBeCloseTo(1);
    expect(designerScore({ max_sim: 0.8, mean_top3: 0.6, open_bonus: 0 })).toBeCloseTo(0.63);
  });
  it("maps to 55..100", () => {
    expect(toPercent(0)).toBe(55);
    expect(toPercent(1)).toBe(100);
    expect(toPercent(0.5)).toBe(78);
    expect(toPercent(7)).toBe(100);
    expect(toPercent(-1)).toBe(55);
  });
  it("clamps Claude adjustment to -10..+5 and the result to 55..100", () => {
    expect(applyAdjustment(90, 20)).toBe(95);
    expect(applyAdjustment(90, -30)).toBe(80);
    expect(applyAdjustment(98, 5)).toBe(100);
    expect(applyAdjustment(58, -10)).toBe(55);
  });
  it("aggregates top-3 works per designer and the open_to bonus", () => {
    const c = aggregate(
      [
        { work_id: "a1", owner_id: "A", sim: 0.9 },
        { work_id: "a2", owner_id: "A", sim: 0.5 },
        { work_id: "a3", owner_id: "A", sim: 0.4 },
        { work_id: "a4", owner_id: "A", sim: 0.1 },
        { work_id: "b1", owner_id: "B", sim: 0.95 },
      ],
      new Map([["A", ["freelance"]]]),
      "freelance",
    );
    const a = c.find((x) => x.designer_id === "A")!;
    expect(a.work_ids).toEqual(["a1", "a2", "a3"]);
    expect(a.mean_top3).toBeCloseTo(0.6);
    expect(a.open_bonus).toBe(1);
  });
  it("puts designers not open to the offer type last", () => {
    const ranked = rankCandidates(
      [
        { designer_id: "closed", max_sim: 0.99, mean_top3: 0.99, open_bonus: 0, work_ids: [] },
        { designer_id: "open", max_sim: 0.4, mean_top3: 0.4, open_bonus: 1, work_ids: [] },
      ],
      "internship",
    );
    expect(ranked.map((r) => r.designer_id)).toEqual(["open", "closed"]);
  });
  it("hashes queries stably", () => {
    expect(queryHash("yozgi ko'ylak")).toBe(queryHash("yozgi ko'ylak"));
    expect(queryHash("a")).not.toBe(queryHash("b"));
  });
});
