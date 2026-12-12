import { describe, expect, it } from "vitest";
import type { Look } from "@/lib/demo-art/garment";
import { blendLooks } from "@/lib/mix-blend";

const a: Look = { garment: "dress", colors: ["#EFD9CE"], pattern: "linen", sleeve: "short" };
const b: Look = { garment: "chopon", colors: ["#1F4E9C", "#C9A227"], pattern: "adras", sleeve: "long", pockets: true };

describe("AI Mixer demo blend", () => {
  it("keeps the silhouette of the first work and takes colour and fabric from the second", () => {
    const m = blendLooks(a, b);
    expect(m.garment).toBe("dress");
    expect(m.sleeve).toBe("short");
    expect(m.colors[0]).toBe("#1F4E9C");
    expect(m.pattern).toBe("adras");
    expect(m.pockets).toBe(true);
  });
  it("'Yana variant' swaps the roles", () => {
    const m = blendLooks(a, b, 1);
    expect(m.garment).toBe("chopon");
    expect(m.colors[0]).toBe("#EFD9CE");
    expect(m.pattern).toBe("linen");
  });
});
