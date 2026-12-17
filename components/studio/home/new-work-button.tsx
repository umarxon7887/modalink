"use client";
import { apiFetch } from "@/lib/api-client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "@/components/ui/toast";
import type { GarmentType } from "@/lib/demo-art/garment";
import type { CroquisFigure, EditorMode, EditorPanel, PaperPreset } from "@/lib/studio/doc";

export interface CreateWorkOptions {
  mode?: EditorMode;
  panel?: EditorPanel;
  forOffer?: string | null;
  title?: string;
  garment_type?: GarmentType;
  paper?: PaperPreset;
  template?: { figure: CroquisFigure; view: "front" | "back" } | null;
  /** a version (e.g. an AI idea) shown at 30 % under the drawing */
  reference_version_id?: string;
}

/** Creates a draft (POST /api/works) with its studio document and opens the editor in the requested mode. */
export function useCreateWork() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function create(opts: CreateWorkOptions = {}) {
    if (busy) return;
    setBusy(true);
    const mode = opts.mode ?? "eskiz";
    try {
      const body = {
        ...(opts.title?.trim() ? { title: opts.title.trim() } : {}),
        ...(opts.garment_type ? { garment_type: opts.garment_type } : {}),
        ...(opts.paper ? { paper: opts.paper } : {}),
        ...(opts.template !== undefined ? { template: opts.template } : {}),
        ...(opts.reference_version_id ? { reference_version_id: opts.reference_version_id } : {}),
        last_mode: mode,
      };
      const res = await apiFetch("/api/works", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message_uz);
      const q = new URLSearchParams({ mode, ...(opts.panel ? { panel: opts.panel } : {}), ...(opts.forOffer ? { for_offer: opts.forOffer } : {}) }).toString();
      router.push(`/studio/${data.work.id}?${q}`);
      return data.work as { id: string };
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : "Ish yaratib bo'lmadi.");
      setBusy(false);
      return null;
    }
  }
  return { create, busy };
}
