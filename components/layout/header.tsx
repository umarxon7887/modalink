"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Avatar } from "@/components/ui/misc";
import { Logo } from "./logo";
import { NavLinks } from "./nav-links";
import { NotificationBell } from "./notification-bell";
import { apiFetch } from "@/lib/api-client";

export interface HeaderUser {
  fullName: string;
  handle: string;
  avatarUrl: string | null;
  creditsLeft: number;
  role: "designer" | "business";
  orgSlug: string | null;
}

/** Signed-in user for the header; key ["page", …] so useAppRouter().refresh() reloads it (credits counter). */
function useHeaderUser(): HeaderUser | null {
  const { data } = useQuery({
    queryKey: ["page", "header"],
    queryFn: async () => {
      const res = await apiFetch("/api/page-data/header");
      return res.ok ? (((await res.json()).data?.user as HeaderUser | null) ?? null) : null;
    },
  });
  return data ?? null;
}

export function Header() {
  const user = useHeaderUser();
  return (
    <header className="material sticky top-0 z-40 border-b border-separator/70 !bg-surface/95">
      <div className="mx-auto flex min-h-14 max-w-[1440px] flex-wrap items-center gap-x-6 px-4 md:flex-nowrap md:px-6">
        <Logo />
        <NavLinks />
        <div className="ml-auto flex h-14 items-center gap-3">
          {user ? (
            <>
              <span className="hidden text-footnote text-muted lg:inline" data-testid="credits">
                Bugun {user.creditsLeft} ta bepul render qoldi
              </span>
              <NotificationBell />
              <span className="hidden h-6 items-center rounded-full border border-separator px-2.5 text-footnote font-medium sm:inline-flex" data-testid="role-badge">
                {user.role === "business" ? "Biznes" : "Dizayner"}
              </span>
              <Link
                href={user.role === "business" ? (user.orgSlug ? `/t/${user.orgSlug}` : "/tashkilot/yangi") : `/d/${user.handle}`}
                aria-label={user.role === "business" ? "Tashkilot sahifasi" : "Mening profilim"}
                className="rounded-full"
              >
                <Avatar name={user.fullName} src={user.avatarUrl} size={32} />
              </Link>
            </>
          ) : (
            <Link href="/kirish" className="pressable rounded-full bg-ink px-4 py-1.5 text-subhead font-semibold text-white">
              Kirish
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
