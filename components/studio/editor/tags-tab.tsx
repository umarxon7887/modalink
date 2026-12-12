"use client";
import type { WorkDetailDTO } from "@/lib/data/types";

export function TagsTab({ work }: { work: WorkDetailDTO; update: (fn: (w: WorkDetailDTO) => WorkDetailDTO) => void }) {
  return <p className="p-2 text-subhead text-muted">{work.tags_uz ? "" : "Teglar AI tahlilidan keyin paydo bo'ladi."}</p>;
}
