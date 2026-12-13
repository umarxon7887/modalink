"use client";
import { apiFetch } from "@/lib/api-client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "@/components/ui/toast";

export type ToolKey = "render" | "variants" | "brush" | "fabric" | "advisor";

/** Creates an empty draft (POST /api/works) and opens the editor, optionally with a tool active. */
export function useCreateWork() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function create(tool?: ToolKey, forOffer?: string | null) {
    if (busy) return;
    setBusy(true);
    try {
      const res = await apiFetch("/api/works", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message_uz);
      const q = new URLSearchParams({ ...(tool ? { tool } : {}), ...(forOffer ? { for_offer: forOffer } : {}) }).toString();
      router.push(`/studio/${data.work.id}${q ? `?${q}` : ""}`);
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : "Ish yaratib bo'lmadi.");
      setBusy(false);
    }
  }
  return { create, busy };
}
