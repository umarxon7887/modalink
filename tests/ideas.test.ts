import { describe, expect, it } from "vitest";
import { garmentSvg } from "@/lib/demo-art/garment";
import { palettes, previewIdea } from "@/lib/ideas";

describe("Studio idea previews", () => {
  it("creates three distinct previews for a single brief", () => {
    const previews = [0, 1, 2].map(i => previewIdea("Yozgi adras ko'ylak, Lavanda", i));
    expect(new Set(previews.map(({ look }) => garmentSvg(look))).size).toBe(3);
    expect(previews.every(({ look }) => look.pattern === "adras" && look.garment === "dress")).toBe(true);
  });

  it("keeps the source unchanged across successive revisions", () => {
    const a = previewIdea("Yozgi adras ko‘ylak, Lavanda", 0).look;
    const b = previewIdea("Yenglarini uzunroq qil", 0, a).look;
    const c = previewIdea("Zumrad rangga o'zgartir", 0, b).look;
    expect(a.sleeve).toBe("short");
    expect(c).toEqual({ ...a, colors: palettes[0].colors, sleeve: "long" });
    expect(previewIdea("Naqshlarni kamaytir", 0, c).look.pattern).toBe("solid");
  });

  it("respects fabric and garment selections over a conflicting sample prompt", () => {
    const { look } = previewIdea("Milliy ko'ylak\nKiyim turi — Shim\nMato — Ipak", 0);
    expect(look).toMatchObject({ garment: "pants", pattern: "silk" });
  });
});
