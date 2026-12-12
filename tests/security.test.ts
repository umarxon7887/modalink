import { describe, expect, it } from "vitest";
import { rateLimit, TtlCache } from "@/lib/rate-limit";

describe("rate limit", () => {
  it("allows N per window then blocks, then resets", () => {
    const k = `t-${Math.random()}`;
    for (let i = 0; i < 10; i++) expect(rateLimit(k, 10, 60_000, 1000)).toBe(true);
    expect(rateLimit(k, 10, 60_000, 1000)).toBe(false);
    expect(rateLimit(k, 10, 60_000, 62_000)).toBe(true);
  });
});

describe("ttl cache", () => {
  it("expires entries", () => {
    const c = new TtlCache<number>(100);
    c.set("a", 1, 0);
    expect(c.get("a", 50)).toBe(1);
    expect(c.get("a", 150)).toBeUndefined();
  });
});
