"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function NavLinks() {
  const pathname = usePathname();
  // Platform spec §4: Katalog · Studio · Hamjamiyat · Takliflar · Yarmarka
  const items = [
    { href: "/katalog", label: "Katalog" },
    { href: "/studio", label: "Studio" },
    { href: "/hamjamiyat", label: "Hamjamiyat" },
    { href: "/takliflar", label: "Takliflar" },
    { href: "/yarmarka", label: "Yarmarka" },
  ];
  return (
    <nav aria-label="Asosiy navigatsiya" className="order-last -mx-1 flex w-full items-center gap-1 overflow-x-auto pb-2 md:order-none md:mx-0 md:w-auto md:pb-0">
      {items.map((it) => {
        const active = pathname === it.href || (it.href !== "/" && pathname.startsWith(it.href + "/")) || pathname === it.href;
        return (
          <Link
            key={it.label}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-full px-3 py-1.5 text-subhead text-muted hover:text-ink",
              active && "bg-black/[0.06] font-medium text-ink",
            )}
          >
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
