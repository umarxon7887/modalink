import { describe, expect, it } from "vitest";
import { CreateWorkInput, PatchWorkInput } from "@/lib/schemas/api";
import { newStudioDoc, paperLabel, resolveMode, studioHref } from "@/lib/studio/doc";

describe("studio doc (eskiz studio stage 1)", () => {
  it("new document: paper preset, template, four starter layers with Figura locked", () => {
    const doc = newStudioDoc({ garment: "skirt", paper: "A4", template: { figure: "female", view: "back" } });
    expect(doc.paper).toMatchObject({ preset: "A4", w_cm: 21, h_cm: 29.7 });
    expect(doc.template).toEqual({ figure: "female", view: "back", heads: 9 });
    expect(doc.layers.map((l) => l.name)).toEqual(["Figura", "Kontur", "Rang", "Detallar"]);
    expect(doc.layers[0]).toMatchObject({ kind: "template", locked: true });
    expect(paperLabel(doc.paper)).toBe("A4 · 21×29.7 sm");
    expect(paperLabel(newStudioDoc({ paper: "infinite" }).paper)).toBe("Cheksiz varaq");
  });

  it("mode: URL wins, then last_mode, then legacy AI works, else Eskiz", () => {
    expect(resolveMode({ query: "lekalo", lastMode: "ai" })).toBe("lekalo");
    expect(resolveMode({ query: "nonsense", lastMode: "ai" })).toBe("ai");
    expect(resolveMode({ legacyTool: "render" })).toBe("ai");
    expect(resolveMode({ hasResult: true })).toBe("ai");
    expect(resolveMode({})).toBe("eskiz");
  });

  it("work links open the last mode", () => {
    expect(studioHref({ id: "w1", last_mode: "lekalo" })).toBe("/studio/w1?mode=lekalo");
    expect(studioHref({ id: "w1", last_mode: null })).toBe("/studio/w1");
    expect(studioHref({ id: "w1", last_mode: "eskiz" }, { panel: "mato" })).toBe("/studio/w1?mode=eskiz&panel=mato");
  });

  it("API input: modes and papers are validated, the reference image path is never accepted from the client", () => {
    expect(CreateWorkInput.safeParse({ last_mode: "lekalo", paper: "A3", template: { figure: "child", view: "front" } }).success).toBe(true);
    expect(CreateWorkInput.safeParse({ last_mode: "3d" }).success).toBe(false);
    const doc = { ...newStudioDoc(), reference: { image_url: "x", image_path: "someone-else/private.png", opacity: 1 } };
    const parsed = PatchWorkInput.parse({ studio_doc: doc, last_mode: "ai" });
    expect(parsed.studio_doc).not.toHaveProperty("reference");
    expect(PatchWorkInput.safeParse({ last_mode: "video" }).success).toBe(false);
  });
});
