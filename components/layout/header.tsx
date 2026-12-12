import Link from "next/link";
import { Avatar } from "@/components/ui/misc";
import { Logo } from "./logo";
import { NavLinks } from "./nav-links";

export interface HeaderUser {
  fullName: string;
  handle: string;
  avatarUrl: string | null;
  creditsLeft: number;
}

export function Header({ user }: { user: HeaderUser | null }) {
  return (
    <header className="material sticky top-0 z-40 border-b border-separator/70">
      <div className="mx-auto flex min-h-14 max-w-[1440px] flex-wrap items-center gap-x-6 px-4 md:flex-nowrap md:px-6">
        <Logo />
        <NavLinks handle={user?.handle ?? null} />
        <div className="ml-auto flex h-14 items-center gap-3">
          {user ? (
            <>
              <span className="hidden text-footnote text-muted sm:inline" data-testid="credits">
                Bugun {user.creditsLeft} ta bepul render qoldi
              </span>
              <Link href={`/d/${user.handle}`} aria-label="Mening profilim" className="rounded-full">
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
