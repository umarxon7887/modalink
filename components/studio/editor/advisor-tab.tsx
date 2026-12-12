"use client";
import { Briefcase, Lightbulb, Sparkles, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import type { VersionDTO, WorkDetailDTO } from "@/lib/data/types";
import { postJson } from "@/lib/editor/api";
import { useEditor } from "@/lib/editor/store";
import type { Advice, Tags } from "@/lib/schemas/analyze";
import type { RunFn } from "./editor";

type AnalyzeResponse = { work: Pick<WorkDetailDTO, "title" | "description" | "tags" | "tags_uz" | "advice"> };

export function useAnalyze(work: WorkDetailDTO, result: VersionDTO | null, run: RunFn, update: (fn: (w: WorkDetailDTO) => WorkDetailDTO) => void) {
  return async () => {
    if (!result) return null;
    return run("analyze", async () => {
      const res = await postJson<AnalyzeResponse>("/api/ai/analyze", { work_id: work.id, version_id: result.id });
      update((w) => ({ ...w, ...res.work }));
      return res.work;
    });
  };
}

function Section({ icon: Icon, title, items }: { icon: typeof ThumbsUp; title: string; items: string[] }) {
  return (
    <section className="rounded-[14px] bg-ai-soft p-3">
      <h4 className="flex items-center gap-1.5 text-subhead font-semibold text-ai">
        <Icon className="size-4" strokeWidth={1.75} aria-hidden /> {title}
      </h4>
      <ul className="mt-2 space-y-1.5">
        {items.map((t) => (
          <li key={t} className="text-subhead leading-5 text-ink">
            {t}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AdvisorTab({ work, result, run, update }: { work: WorkDetailDTO; result: VersionDTO | null; run: RunFn; update: (fn: (w: WorkDetailDTO) => WorkDetailDTO) => void }) {
  const busy = useEditor((s) => s.busy);
  const analyze = useAnalyze(work, result, run, update);
  const advice = work.advice as Advice | null;
  if (!result) return <p className="p-2 text-subhead text-muted">AI maslahatchi renderni tahlil qiladi. Avval render qiling.</p>;
  return (
    <div className="space-y-3 p-1" aria-live="polite">
      <p className="text-subhead text-muted">Mentor ishingizni ko&apos;rib, kuchli tomonlar, maslahatlar va mos bizneslarni aytadi. Teglar ham yangilanadi.</p>
      <Button
        variant="ai"
        className="w-full"
        loading={busy?.task === "analyze"}
        disabled={!!busy}
        onClick={async () => {
          const r = await analyze();
          if (r) toast.success("Tahlil tayyor, teglar yangilandi");
        }}
      >
        {!busy && <Sparkles className="size-4" strokeWidth={1.75} aria-hidden />}
        {advice ? "Qayta tahlil qilish" : "Tahlil qilish"}
      </Button>
      {busy?.task === "analyze" ? (
        <div className="space-y-2" role="status" aria-label="Tahlil qilinmoqda">
          {[0, 1, 2].map((i) => (
            <div key={i} className="ai-shimmer h-24 rounded-[14px]" />
          ))}
        </div>
      ) : advice ? (
        <div className="space-y-2" data-testid="advice">
          <Section icon={ThumbsUp} title="Kuchli tomonlar" items={advice.strengths} />
          <Section icon={Lightbulb} title="Yaxshilash bo'yicha maslahatlar" items={advice.improvements} />
          <Section icon={Briefcase} title="Qaysi bizneslarga mos" items={advice.business_fit} />
        </div>
      ) : null}
    </div>
  );
}

export type { Tags };
