"use client";
import { Plus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "@/components/ui/toast";
import type { WorkDetailDTO } from "@/lib/data/types";
import { patchWork } from "@/lib/editor/api";
import type { Tags } from "@/lib/schemas/analyze";

type ListKey = "style" | "fabric" | "season" | "occasion" | "keywords";
const GROUPS: { key: ListKey; label: string }[] = [
  { key: "style", label: "Uslub" },
  { key: "fabric", label: "Mato" },
  { key: "season", label: "Mavsum" },
  { key: "occasion", label: "Vaziyat" },
  { key: "keywords", label: "Kalit so'zlar" },
];

/** Editable Uzbek tag chips (F6). English tags stay untouched for search. */
export function TagEditor({ value, onChange }: { value: Tags; onChange: (t: Tags) => void }) {
  const [draft, setDraft] = useState<Record<string, string>>({});
  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1 text-footnote text-muted">Kiyim turi</p>
        <input
          aria-label="Kiyim turi"
          value={value.garment_type}
          onChange={(e) => onChange({ ...value, garment_type: e.target.value })}
          className="h-8 w-full rounded-input border border-separator bg-surface px-2 text-subhead"
        />
      </div>
      {GROUPS.map((g) => (
        <div key={g.key}>
          <p className="mb-1 text-footnote text-muted">{g.label}</p>
          <div className="flex flex-wrap gap-1.5">
            {value[g.key].map((t, i) => (
              <span key={`${t}-${i}`} className="inline-flex h-7 items-center gap-1 rounded-full bg-ai-soft pl-2.5 pr-1.5 text-footnote font-medium text-ai">
                {t}
                <button
                  type="button"
                  aria-label={`"${t}" tegini olib tashlash`}
                  onClick={() => onChange({ ...value, [g.key]: value[g.key].filter((_, j) => j !== i) })}
                  className="rounded-full p-0.5 hover:bg-ai/10"
                >
                  <X className="size-3" strokeWidth={2} />
                </button>
              </span>
            ))}
            <form
              className="inline-flex"
              onSubmit={(e) => {
                e.preventDefault();
                const v = (draft[g.key] ?? "").trim();
                if (!v) return;
                onChange({ ...value, [g.key]: [...value[g.key], v] });
                setDraft({ ...draft, [g.key]: "" });
              }}
            >
              <input
                aria-label={`${g.label}: yangi teg`}
                placeholder="qo'shish"
                value={draft[g.key] ?? ""}
                onChange={(e) => setDraft({ ...draft, [g.key]: e.target.value })}
                className="h-7 w-20 rounded-full border border-dashed border-separator bg-transparent px-2 text-footnote focus:w-28 focus:border-ai focus:outline-none"
              />
              <button type="submit" aria-label={`${g.label}: teg qo'shish`} className="sr-only">
                <Plus />
              </button>
            </form>
          </div>
        </div>
      ))}
      {value.colors.length > 0 && (
        <div>
          <p className="mb-1 text-footnote text-muted">Ranglar</p>
          <div className="flex flex-wrap gap-1.5">
            {value.colors.map((c) => (
              <span key={c.hex} className="inline-flex h-7 items-center gap-1.5 rounded-full border border-separator bg-surface px-2 text-footnote">
                <span className="size-3.5 rounded-full border border-black/10" style={{ background: c.hex }} aria-hidden />
                {c.name_uz}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function TagsTab({ work, update }: { work: WorkDetailDTO; update: (fn: (w: WorkDetailDTO) => WorkDetailDTO) => void }) {
  const tags = work.tags_uz as Tags | null;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!tags) return;
    const t = setTimeout(() => patchWork(work.id, { tags_uz: tags }).catch((e) => toast.error(e.message)), 1000);
    return () => clearTimeout(t);
  }, [tags, work.id]);

  if (!tags) return <p className="p-2 text-subhead text-muted">Teglar AI maslahatchi tahlilidan keyin paydo bo&apos;ladi.</p>;
  return (
    <div className="p-1" data-testid="tags">
      <TagEditor value={tags} onChange={(t) => update((w) => ({ ...w, tags_uz: t }))} />
    </div>
  );
}
