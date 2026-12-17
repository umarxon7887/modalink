"use client";
import { create } from "zustand";
import type { GarmentType } from "@/lib/demo-art/garment";

export type Tool = "pen" | "eraser" | "brush" | null;
export type Tab = "variants" | "advisor" | "history" | "tags";

export interface Stroke {
  tool: "pen" | "eraser";
  size: number;
  /** 0–1, from the edge slider (default 1) */
  opacity?: number;
  points: number[];
}

/** Editor UI state (spec §5: Zustand for editor state; server data lives in TanStack Query). */
interface EditorState {
  tool: Tool;
  penSize: number;
  penOpacity: number;
  brushSize: number;
  tab: Tab;
  compare: boolean;
  // sketch canvas
  strokes: Stroke[];
  redo: Stroke[];
  template: GarmentType | null;
  sketchDirty: boolean;
  // brush mask over the render (F3)
  mask: { size: number; points: number[] }[];
  // prompt bar
  description: string;
  style: string;
  garment: GarmentType;
  instruction: string;
  // AI status
  busy: null | { task: "render" | "variants" | "edit" | "fabric" | "analyze"; startedAt: number };

  set: (p: Partial<EditorState>) => void;
  addStroke: (s: Stroke) => void;
  extendStroke: (x: number, y: number) => void;
  undo: () => void;
  redoStroke: () => void;
  clearSketch: () => void;
  addMaskStroke: (size: number, x: number, y: number) => void;
  extendMask: (x: number, y: number) => void;
}

export const useEditor = create<EditorState>((set, get) => ({
  tool: "pen",
  penSize: 4,
  penOpacity: 1,
  brushSize: 48,
  tab: "history",
  compare: false,
  strokes: [],
  redo: [],
  template: null,
  sketchDirty: false,
  mask: [],
  description: "",
  style: "Minimal",
  garment: "dress",
  instruction: "",
  busy: null,

  set: (p) => set(p),
  addStroke: (s) => set({ strokes: [...get().strokes, s], redo: [], sketchDirty: true }),
  extendStroke: (x, y) => {
    const strokes = get().strokes.slice();
    const last = strokes[strokes.length - 1];
    if (!last) return;
    strokes[strokes.length - 1] = { ...last, points: [...last.points, x, y] };
    set({ strokes });
  },
  undo: () => {
    const s = get().strokes;
    if (!s.length) return;
    set({ strokes: s.slice(0, -1), redo: [...get().redo, s[s.length - 1]], sketchDirty: true });
  },
  redoStroke: () => {
    const r = get().redo;
    if (!r.length) return;
    set({ strokes: [...get().strokes, r[r.length - 1]], redo: r.slice(0, -1), sketchDirty: true });
  },
  clearSketch: () => set({ strokes: [], redo: [], template: null, sketchDirty: false }),
  addMaskStroke: (size, x, y) => set({ mask: [...get().mask, { size, points: [x, y, x + 0.1, y] }] }),
  extendMask: (x, y) => {
    const m = get().mask.slice();
    const last = m[m.length - 1];
    if (!last) return;
    m[m.length - 1] = { ...last, points: [...last.points, x, y] };
    set({ mask: m });
  },
}));
