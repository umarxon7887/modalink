import type { GarmentType } from "@/lib/demo-art/garment";

/** Editor modes (docs/eskiz-studio/QURISH-TOPSHIRIQ.md §1): one editor, three modes, Mato is a panel inside Eskiz. */
export const EDITOR_MODES = ["eskiz", "lekalo", "ai"] as const;
export type EditorMode = (typeof EDITOR_MODES)[number];
export const MODE_LABELS: Record<EditorMode, string> = { eskiz: "Eskiz", lekalo: "Lekalo", ai: "AI ko'rinish" };
export const isEditorMode = (v: unknown): v is EditorMode => typeof v === "string" && (EDITOR_MODES as readonly string[]).includes(v);

export type EditorPanel = "mato";
export const isEditorPanel = (v: unknown): v is EditorPanel => v === "mato";

export type PaperPreset = "A3" | "A4" | "infinite";
export const PAPERS: Record<PaperPreset, { label: string; w_cm: number; h_cm: number }> = {
  A3: { label: "A3", w_cm: 29.7, h_cm: 42 },
  A4: { label: "A4", w_cm: 21, h_cm: 29.7 },
  infinite: { label: "Cheksiz", w_cm: 0, h_cm: 0 },
};
export const PX_PER_CM = 37.8; // 96 dpi

export type CroquisFigure = "female" | "male" | "child";
export type CroquisView = "front" | "back" | "side";
export const FIGURE_LABELS: Record<CroquisFigure, string> = { female: "Ayol", male: "Erkak", child: "Bola" };
export const VIEW_LABELS: Record<CroquisView, string> = { front: "Old", back: "Orqa", side: "Yon" };

export type BrushId = "pencil" | "fineliner" | "marker" | "watercolor" | "stitch";
export type Stroke = { brush: BrushId; color: string; size: number; opacity: number; points: [number, number, number, number?][]; erase?: boolean };
export type VectorPath = { d: string; stroke: string; width: number; fill?: string | null };
export type Layer = {
  id: string;
  name: string;
  kind: "raster" | "vector" | "template" | "notes";
  visible: boolean;
  locked: boolean;
  opacity: number;
  blend: "normal" | "multiply" | "overlay" | "screen";
  clip_to?: string;
  strokes: Stroke[];
  paths?: VectorPath[];
  raster_url?: string;
};
export type Zone = { id: string; name: string; path: string; fabric_id: string | null; repeat_scale: number; angle: 0 | 90 | 45; keep_shading: boolean };
/** Pattern document (stage 4). Kept opaque until then. */
export type PatternDoc = { pieces: unknown[]; size: number; size_range: number[] };

export type StudioDoc = {
  v: 1;
  units: "cm";
  paper: { preset: PaperPreset; w_cm: number; h_cm: number; px_per_cm: number };
  garment: GarmentType;
  template: { figure: CroquisFigure; view: CroquisView; heads: 9 | 10 } | null;
  layers: Layer[];
  zones: Zone[];
  pattern: PatternDoc | null;
  /**
   * Light reference image under the drawing (e.g. from an AI idea). `image_path` is the storage path and is
   * what we persist; `image_url` is filled in when the work is read (signed URLs expire).
   */
  reference?: { image_url: string; image_path?: string; opacity: number } | null;
};

const layer = (id: string, name: string, kind: Layer["kind"], locked = false): Layer => ({
  id, name, kind, visible: true, locked, opacity: 1, blend: "normal", strokes: [],
});

/** A fresh document: Figura (template, locked, not exported) · Kontur · Rang · Detallar. */
export function newStudioDoc(opts: {
  garment?: GarmentType;
  paper?: PaperPreset;
  template?: { figure: CroquisFigure; view: CroquisView } | null;
  reference?: StudioDoc["reference"];
} = {}): StudioDoc {
  const preset = opts.paper ?? "A3";
  const p = PAPERS[preset];
  return {
    v: 1,
    units: "cm",
    paper: { preset, w_cm: p.w_cm, h_cm: p.h_cm, px_per_cm: PX_PER_CM },
    garment: opts.garment ?? "dress",
    template: opts.template ? { ...opts.template, heads: 9 } : null,
    layers: [layer("figura", "Figura", "template", true), layer("kontur", "Kontur", "raster"), layer("rang", "Rang", "raster"), layer("detallar", "Detallar", "raster")],
    zones: [],
    pattern: null,
    reference: opts.reference ?? null,
  };
}

/** Mode a work opens in when the URL does not name one. */
export function resolveMode(opts: { query?: string | null; lastMode?: string | null; legacyTool?: string | null; hasResult?: boolean }): EditorMode {
  if (isEditorMode(opts.query)) return opts.query;
  if (isEditorMode(opts.lastMode)) return opts.lastMode;
  // works made before the eskiz studio were AI works; old ?tool= links were all AI tools
  if (opts.legacyTool || opts.hasResult) return "ai";
  return "eskiz";
}

/** Link to a work in the editor, opening it in the mode it was last left in. */
export function studioHref(work: { id: string; last_mode?: string | null }, extra: Record<string, string> = {}) {
  const q = new URLSearchParams({ ...(isEditorMode(work.last_mode) ? { mode: work.last_mode } : {}), ...extra }).toString();
  return `/studio/${work.id}${q ? `?${q}` : ""}`;
}

export function paperLabel(paper: StudioDoc["paper"]) {
  return paper.preset === "infinite" ? "Cheksiz varaq" : `${paper.preset} · ${paper.w_cm}×${paper.h_cm} sm`;
}
