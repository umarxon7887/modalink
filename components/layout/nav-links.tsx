"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function NavLinks({ handle }: { handle: string | null }) {
  const pathname = usePathname();
  const items = [
    { href: "/studio", label: "Studio" },
    { href: "/katalog", label: "Katalog" },
    { href: "/hamjamiyat", label: "Hamjamiyat" },
    { href: handle ? `/d/${handle}` : "/kirish", label: "Profil" },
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
