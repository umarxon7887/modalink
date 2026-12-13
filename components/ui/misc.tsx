"use client";
import * as SliderPrimitive from "@radix-ui/react-slider";
import * as React from "react";
import { cn } from "@/lib/utils";
import { Face, Spark } from "./ml";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-card border border-line bg-surface", className)} {...props} />;
}

type BadgeTone = "draft" | "published" | "ready" | "ai" | "neutral";
export function Badge({ tone = "neutral", className, children }: { tone?: BadgeTone; className?: string; children: React.ReactNode }) {
  const tones: Record<BadgeTone, string> = {
    draft: "bg-terracotta-soft text-terracotta-2",
    published: "bg-sage-soft text-sage-2",
    ready: "bg-sage-soft text-sage-2",
    ai: "bg-violet-soft text-violet-2",
    neutral: "bg-ivory-2 text-grey-1",
  };
  return (
    <span className={cn("inline-flex h-[26px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill px-2.5 text-[12px] font-semibold", tones[tone], className)}>
      {tone === "ready" && <span className="ready-dot size-[7px] rounded-full bg-sage" aria-hidden />}
      {tone === "ai" && <Spark className="size-3" />}
      {children}
    </span>
  );
}

/** Purple "AI · 3-variant" label on AI results (spec §8). */
export function AiLabel({ n, kind = "variant", compact, className }: { n: number; kind?: string; compact?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex h-[26px] items-center gap-1.5 rounded-pill bg-violet-soft px-2.5 text-[12px] font-bold text-violet-2", className)}>
      <Spark className="size-3" />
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
        "pressable inline-flex h-[30px] items-center gap-1.5 rounded-pill border px-3 text-[12.5px] font-semibold",
        !selected && tone === "default" && "border-line bg-white text-ink hover:border-line-2 hover:bg-ivory",
        !selected && tone === "ai" && "border-transparent bg-violet-soft text-violet-2 hover:border-violet-line",
        selected && tone === "default" && "border-obsidian bg-obsidian text-white",
        selected && tone === "ai" && "border-violet bg-violet text-white",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-[14px]", className)} aria-hidden />;
}

export function Avatar({ name, src, size = 32 }: { name: string; src?: string | null; size?: number }) {
  return <Face name={name} src={src} size={size} />;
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
      <SliderPrimitive.Track className="relative h-1 grow rounded-full bg-ivory-2">
        <SliderPrimitive.Range className="absolute h-full rounded-full bg-violet" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb aria-label={label} className="block size-5 rounded-full border border-line bg-white shadow-card" />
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
    <div role="tablist" aria-label={label} className={cn("flex gap-0.5 rounded-button bg-ivory-2 p-1", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          type="button"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "pressable h-8 flex-1 whitespace-nowrap rounded-[9px] px-2 text-[13px] font-semibold",
            value === o.value ? "bg-white text-ink shadow-[0_1px_3px_rgba(0,0,0,.08)]" : "text-grey-1 hover:text-ink",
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
        "h-11 w-full rounded-input border border-line bg-white px-3 text-subhead text-ink placeholder:text-grey-2 transition-[border-color,box-shadow] hover:border-line-2 focus:border-violet-line focus:shadow-[0_0_0_4px_var(--color-violet-soft)] focus:outline-none",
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
        "w-full rounded-input border border-line bg-white px-3 py-2 text-subhead text-ink placeholder:text-grey-2 transition-[border-color,box-shadow] hover:border-line-2 focus:border-violet-line focus:shadow-[0_0_0_4px_var(--color-violet-soft)] focus:outline-none",
        className,
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1.5 block text-[13px] font-semibold text-grey-1", className)} {...props} />;
}
