import Link from "next/link";
import { cn } from "@/lib/utils";

/** "ModaLink✳" wordmark: Playfair, violet spark that slowly rotates. `compact` = spark only (icon rail). */
export function Logo({ tone = "dark", compact, className, href = "/" }: { tone?: "dark" | "light"; compact?: boolean; className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("serif inline-flex items-start gap-1 text-[27px] font-semibold leading-none", tone === "dark" ? "text-white" : "text-ink", className)} aria-label="ModaLink bosh sahifa">
      {!compact && <span>ModaLink</span>}
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden className={cn("logo-spin text-violet", compact ? "size-7" : "-mt-1 size-[18px]")}>
        <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1" />
      </svg>
    </Link>
  );
}
