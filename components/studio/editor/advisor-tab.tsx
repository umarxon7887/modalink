"use client";
import type { VersionDTO, WorkDetailDTO } from "@/lib/data/types";
import type { RunFn } from "./editor";

export function AdvisorTab({ result }: { work: WorkDetailDTO; result: VersionDTO | null; run: RunFn; update: (fn: (w: WorkDetailDTO) => WorkDetailDTO) => void }) {
  return <p className="p-2 text-subhead text-muted">{result ? "AI maslahatchi keyingi bosqichda." : "Avval render qiling."}</p>;
}
