import { describe, expect, it } from "vitest";
import { parseBudgetUzs, parseCount, parseDeadline } from "@/lib/brief-parse";

const today = new Date("2026-12-12T09:00:00Z");
const demo = "Bahor uchun milliy naqshli 5 ta ko'ylak eskizi kerak, byudjet 3 mln so'm, 2 hafta";

describe("brief parsing (demo script, spec §10)", () => {
  it("reads budget, deadline and count", () => {
    expect(parseBudgetUzs(demo)).toBe(3_000_000);
    expect(parseDeadline(demo, today)).toBe("2026-12-26");
    expect(parseCount(demo)).toBe(5);
  });
  it("never invents budget or deadline", () => {
    expect(parseBudgetUzs("Yozgi ko'ylak eskizlari kerak")).toBeNull();
    expect(parseDeadline("Yozgi ko'ylak eskizlari kerak", today)).toBeNull();
  });
  it("understands other units", () => {
    expect(parseBudgetUzs("500 ming so'm")).toBe(500_000);
    expect(parseBudgetUzs("1,5 mln")).toBe(1_500_000);
    expect(parseDeadline("1 oy ichida", today)).toBe("2027-01-11");
    expect(parseDeadline("10 kun", today)).toBe("2026-12-22");
  });
});

import { formatUzs } from "@/lib/brief-parse";
describe("formatUzs", () => {
  it("is deterministic", () => {
    expect(formatUzs(3_000_000)).toBe("3 mln so'm");
    expect(formatUzs(1_500_000)).toBe("1,5 mln so'm");
    expect(formatUzs(500_000)).toBe("500 000 so'm");
    expect(formatUzs(null)).toBe("—");
  });
});
