import Image from "next/image";
import Link from "next/link";
import { assetUrl } from "@/lib/api-client";
import { cn } from "@/lib/utils";

export function Logo({ tone = "dark", compact, className, href = "/" }: { tone?: "dark" | "light"; compact?: boolean; className?: string; href?: string }) {
  const src = compact ? "/andoza-mark.svg" : tone === "dark" ? "/andoza-dark.svg" : "/andoza.svg";

  return (
    <Link href={href} className={cn("inline-flex shrink-0", className)} aria-label="Andoza bosh sahifa">
      <Image
        src={assetUrl(src)}
        alt=""
        width={compact ? 32 : 145}
        height={compact ? 32 : 38}
        className={compact ? "size-8" : "h-auto w-[145px]"}
        unoptimized
        loading="eager"
      />
    </Link>
  );
}
