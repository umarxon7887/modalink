"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/hamjamiyat", label: "Lenta", match: (p: string, f: string | null) => p === "/hamjamiyat" && f !== "news" },
  { href: "/hamjamiyat/xonalar", label: "G'oya xonalari", match: (p: string) => p.startsWith("/hamjamiyat/xonalar") },
  { href: "/hamjamiyat/tanlovlar", label: "Tanlovlar", match: (p: string) => p.startsWith("/hamjamiyat/tanlovlar") },
  { href: "/hamjamiyat?filter=news", label: "Yangiliklar", match: (p: string, f: string | null) => p === "/hamjamiyat" && f === "news" },
];

/** Segmented switch between the community sections (prototype 07 top-right). */
export function CommunityNav() {
  const p = usePathname();
  const f = useSearchParams().get("filter");
  return (
    <nav aria-label="Hamjamiyat bo'limlari" className="inline-flex gap-0.5 rounded-button bg-ivory-2 p-1">
      {ITEMS.map((i) => {
        const on = i.match(p, f);
        return (
          <Link key={i.label} href={i.href} aria-current={on ? "page" : undefined} className={cn("whitespace-nowrap rounded-[9px] px-3.5 py-[7px] text-[13px] font-semibold transition-colors", on ? "bg-white text-ink shadow-[0_1px_3px_rgba(0,0,0,.08)]" : "text-grey-1 hover:text-ink")}>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
