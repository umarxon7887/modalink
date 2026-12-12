"use client";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { Sparkles } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-card bg-surface shadow-card", className)} {...props} />;
}

type BadgeTone = "draft" | "published" | "ready" | "ai" | "neutral";
export function Badge({ tone = "neutral", className, children }: { tone?: BadgeTone; className?: string; children: React.ReactNode }) {
  const tones: Record<BadgeTone, string> = {
    draft: "border border-separator bg-surface/60 text-ink",
    published: "bg-black/[0.06] text-ink",
    ready: "bg-success-soft text-success-text",
    ai: "bg-ai-soft text-ai",
    neutral: "bg-black/[0.06] text-ink",
  };
  return (
    <span className={cn("inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-footnote font-medium", tones[tone], className)}>
      {tone === "ready" && <span className="size-2 rounded-full bg-success" aria-hidden />}
      {tone === "ai" && <Sparkles className="size-3.5" strokeWidth={1.75} aria-hidden />}
      {children}
    </span>
  );
}

/** Purple "AI · 3-variant" label on AI results (spec §8). */
export function AiLabel({ n, kind = "variant", compact, className }: { n: number; kind?: string; compact?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 items-center gap-1 rounded-full bg-ai px-2.5 text-footnote font-semibold text-white shadow-sm", className)}>
      <Sparkles className="size-3.5" strokeWidth={1.75} aria-hidden />
      {compact ? `AI · ${n}` : `AI · ${n}-${kind}`}
    </span>
  );
}

export function Chip({
  selected,
  tone = "default",
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean; tone?: "default" | "ai" }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "pressable inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-footnote font-medium",
        !selected && "border-separator bg-surface text-ink hover:bg-bg",
        selected && tone === "default" && "border-ink bg-ink text-white",
        selected && tone === "ai" && "border-ai bg-ai text-white",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-[12px]", className)} aria-hidden />;
}

export function Avatar({ name, src, size = 32 }: { name: string; src?: string | null; size?: number }) {
  const initials = name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={name} width={size} height={size} className="rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span
      aria-label={name}
      role="img"
      className="inline-flex items-center justify-center rounded-full bg-ink/85 font-semibold text-white"
      style={{ width: size, height: size, fontSize: Math.max(13, size * 0.38) }}
    >
      {initials}
    </span>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  className,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  className?: string;
}) {
  return (
    <SliderPrimitive.Root
      className={cn("relative flex h-5 w-32 touch-none select-none items-center", className)}
      value={[value]}
      min={min}
      max={max}
      step={step}
      onValueChange={(v) => onChange(v[0] ?? value)}
      aria-label={label}
    >
      <SliderPrimitive.Track className="relative h-1 grow rounded-full bg-separator">
        <SliderPrimitive.Range className="absolute h-full rounded-full bg-ink" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb aria-label={label} className="block size-5 rounded-full border border-separator bg-surface shadow-card" />
    </SliderPrimitive.Root>
  );
}

/** Segmented control used for the editor's right-panel tabs (spec §8). */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
  className?: string;
}) {
  return (
    <div role="tablist" aria-label={label} className={cn("flex rounded-[10px] bg-black/[0.06] p-0.5", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          type="button"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "pressable h-8 flex-1 whitespace-nowrap rounded-[8px] px-2 text-footnote font-medium text-ink",
            value === o.value ? "bg-surface shadow-sm" : "hover:bg-black/[0.04]",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-input border border-border-input/60 bg-surface px-3 text-subhead text-ink placeholder:text-muted focus:border-primary focus:outline-none",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full rounded-input border border-border-input/60 bg-surface px-3 py-2 text-subhead text-ink placeholder:text-muted focus:border-primary focus:outline-none",
        className,
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1.5 block text-footnote font-medium text-muted", className)} {...props} />;
}
