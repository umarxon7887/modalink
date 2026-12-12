"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/hamjamiyat", label: "Lenta", match: (p: string, f: string | null) => p === "/hamjamiyat" && f !== "news" },
  { href: "/xabarlar", label: "Suhbatlar", match: (p: string) => p.startsWith("/xabarlar") },
  { href: "/hamjamiyat/xonalar", label: "G'oya xonalari", match: (p: string) => p.startsWith("/hamjamiyat/xonalar") },
  { href: "/hamjamiyat/tanlovlar", label: "Tanlovlar", match: (p: string) => p.startsWith("/hamjamiyat/tanlovlar") },
  { href: "/yarmarka", label: "Tadbirlar va yarmarka", match: (p: string) => p.startsWith("/yarmarka") },
  { href: "/hamjamiyat?filter=news", label: "Moda yangiliklari", match: (p: string, f: string | null) => p === "/hamjamiyat" && f === "news" },
];

export function CommunityNav() {
  const p = usePathname();
  const f = useSearchParams().get("filter");
  return (
    <nav aria-label="Hamjamiyat bo'limlari" className="flex gap-1 overflow-x-auto lg:flex-col">
      {ITEMS.map((i) => (
        <Link key={i.label} href={i.href} aria-current={i.match(p, f) ? "page" : undefined} className={cn("shrink-0 rounded-[10px] px-3 py-2 text-subhead hover:bg-black/[0.04]", i.match(p, f) && "bg-surface font-semibold shadow-sm")}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
