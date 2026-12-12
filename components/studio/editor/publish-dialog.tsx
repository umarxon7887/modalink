"use client";
import type { WorkDetailDTO } from "@/lib/data/types";
import type { RunFn } from "./editor";

export function PublishDialog(_props: { open: boolean; onOpenChange: (o: boolean) => void; work: WorkDetailDTO; run: RunFn; update: (fn: (w: WorkDetailDTO) => WorkDetailDTO) => void }) {
  return null;
}
