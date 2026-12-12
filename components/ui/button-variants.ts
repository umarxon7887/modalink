import { cva } from "class-variance-authority";

/**
 * Colour rule (spec §8): `primary` = only main actions (Render, Nashr, Yangi ish);
 * `ai` = only AI actions; never both on one element. No emoji in labels.
 * Lives outside the "use client" file so server components can style links as buttons.
 */
export const buttonVariants = cva(
  "pressable inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold disabled:opacity-45 disabled:cursor-not-allowed select-none",
  {
    variants: {
      variant: {
        primary: "bg-primary text-white hover:bg-primary-hover",
        ai: "bg-ai text-white hover:brightness-110",
        secondary: "bg-surface text-ink border border-separator hover:bg-bg",
        plain: "bg-transparent text-primary-text hover:bg-black/[0.04]",
        "ai-plain": "bg-ai-soft text-ai hover:brightness-[0.97]",
        destructive: "bg-surface text-danger-text border border-separator hover:bg-danger/5",
      },
      size: {
        sm: "h-8 px-3 text-footnote rounded-[10px]",
        md: "h-10 px-4 text-subhead rounded-button",
        lg: "h-12 px-6 text-callout rounded-button",
        pill: "h-10 px-5 text-subhead rounded-full",
      },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  },
);
