"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Editor shell preferences that outlive a work: which side the tool column sits on (tablet users keep it on
 * the non-dominant hand's side), kept in localStorage.
 */
export const useShellPrefs = create<{ toolSide: "left" | "right"; setToolSide: (s: "left" | "right") => void }>()(
  persist((set) => ({ toolSide: "left", setToolSide: (toolSide) => set({ toolSide }) }), { name: "andoza-studio-shell" }),
);
