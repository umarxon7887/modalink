import { describe, expect, it } from "vitest";
import { COLOR_FAMILIES, colorFamily } from "@/lib/color-family";

describe("colour families for the Katalog Rang filter", () => {
  it("maps every swatch back to its own family", () => {
    for (const c of COLOR_FAMILIES) expect(colorFamily(c.hex)).toBe(c.v);
  });
  it("handles demo palette colours", () => {
    expect(colorFamily("#EFD9CE")).toBe("beige");
    expect(colorFamily("#C9A227")).toBe("yellow");
    expect(colorFamily("not-a-hex")).toBeNull();
  });
});
