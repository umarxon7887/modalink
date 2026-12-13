import { Spark } from "@/components/ui/ml";
import { cn } from "@/lib/utils";

/** Design v2 MatchBadge: soft-violet AI pill with ✳ spark; number always shown (not colour only). */
export function MatchBadge({ score, label = "AI", className }: { score: number; label?: string; className?: string }) {
  return (
    <span
      className={cn("inline-flex h-[26px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill bg-violet-soft px-2.5 text-[12px] font-bold text-violet-2", className)}
      aria-label={`${label}: ${score}% mos`}
    >
      <Spark className="size-3 text-violet" />
      {label}: {score}% mos
    </span>
  );
}

/** Design v2 WhyFit: soft-violet .aibox with shimmer + plain AI reason text. */
export function WhyFit({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("aibox px-3.5 py-2.5", className)}>
      <p className="flex items-center gap-1.5 text-[12px] font-bold text-violet-2">
        <Spark className="size-3 text-violet" /> Nega mos
      </p>
      <p className="mt-0.5 text-[12.5px] leading-snug text-ink">{text}</p>
    </div>
  );
}

/** Design v2 AiSummaryBar: one-line AI summary on a soft-violet .aibox. */
export function AiSummaryBar({ children }: { children: React.ReactNode }) {
  return (
    <p className="aibox flex items-start gap-2.5 px-4 py-3 text-[14px] text-ink" role="note">
      <Spark className="mt-0.5 size-4 shrink-0 text-violet" />
      <span>{children}</span>
    </p>
  );
}
