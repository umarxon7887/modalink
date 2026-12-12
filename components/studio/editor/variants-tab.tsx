"use client";
import type { VersionDTO, WorkDetailDTO } from "@/lib/data/types";
import type { RunFn } from "./editor";

export interface VariantsTabProps {
  work: WorkDetailDTO;
  result: VersionDTO | null;
  byId: Map<string, VersionDTO>;
  aiIndex: Map<string, number>;
  run: RunFn;
  upsertVersions: (vs: VersionDTO[], patch?: Partial<WorkDetailDTO>) => void;
  setCurrent: (v: VersionDTO) => Promise<void>;
  update: (fn: (w: WorkDetailDTO) => WorkDetailDTO) => void;
}

export function VariantsTab({ result }: VariantsTabProps) {
  return <p className="p-2 text-subhead text-muted">{result ? "Rang variantlari keyingi bosqichda." : "Avval render qiling."}</p>;
}
