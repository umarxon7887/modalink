import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/** Spec §8 MatchBadge: purple AI score; number always shown (not colour only). */
export function MatchBadge({ score, label = "AI", className }: { score: number; label?: string; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-ai px-2.5 text-footnote font-semibold text-white", className)} aria-label={`${label}: ${score}% mos`}>
      <Sparkles className="size-3.5" strokeWidth={1.75} aria-hidden />
      {label}: {score}% mos
    </span>
  );
}

/** Spec §8 WhyFit: purple heading + neutral text. AI text is rendered as plain text. */
export function WhyFit({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("rounded-[12px] bg-ai-soft px-3 py-2", className)}>
      <p className="text-footnote font-semibold text-ai">Nega mos</p>
      <p className="text-footnote text-ink">{text}</p>
    </div>
  );
}

/** Spec §8 AiSummaryBar: one-line AI summary on a soft purple background. */
export function AiSummaryBar({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-[12px] bg-ai-soft px-4 py-3 text-subhead text-ink" role="note">
      <Sparkles className="mt-0.5 size-4 shrink-0 text-ai" strokeWidth={1.75} aria-hidden />
      <span>{children}</span>
    </p>
  );
}
