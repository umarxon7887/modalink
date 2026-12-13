import { cva } from "class-variance-authority";

/**
 * Design v2 colour rule (docs/design-v2/DESIGN-V2.md §1): `primary` = violet gradient (main action AND AI),
 * `dark` = obsidian secondary, `secondary` = white outline, `terracotta` = business accents
 * ("Taklif yuborish"). AI actions keep the ✳ spark icon. No emoji in labels.
 * Lives outside the "use client" file so server components can style links as buttons.
 */
export const buttonVariants = cva(
  "btn-lift inline-flex items-center justify-center gap-2 whitespace-nowrap font-bold border border-transparent disabled:opacity-45 disabled:cursor-not-allowed select-none",
  {
    variants: {
      variant: {
        primary: "btn-violet bg-violet text-white",
        ai: "btn-violet bg-violet text-white",
        dark: "bg-obsidian text-white hover:bg-obsidian-2",
        terracotta: "bg-terracotta text-white hover:brightness-95",
        secondary: "bg-white text-ink border-line hover:border-line-2 hover:bg-ivory",
        ghost: "bg-transparent text-ink border-line hover:bg-white",
        plain: "bg-transparent text-violet-2 hover:bg-violet-soft !shadow-none hover:!translate-y-0",
        "ai-plain": "bg-violet-soft text-violet-2 hover:brightness-[0.97]",
        destructive: "bg-white text-danger-text border-line hover:bg-danger/5",
        "on-dark": "bg-transparent text-white border-white/25 hover:bg-white/10",
      },
      size: {
        sm: "h-[34px] px-[13px] text-[13px] rounded-[10px]",
        md: "h-[42px] px-[18px] text-[14px] rounded-button",
        lg: "h-12 px-6 text-[15px] rounded-button",
        pill: "h-10 px-5 text-[14px] rounded-full",
        icon: "size-[42px] rounded-button",
      },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  },
);
