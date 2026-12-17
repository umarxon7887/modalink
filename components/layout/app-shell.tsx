"use client";
import { Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { NewProjectDialog, useNewProject } from "@/components/studio/home/new-project-dialog";
import { cn } from "@/lib/utils";
import { useHeaderUser } from "./header";
import { MAIN_NAV, profileNav } from "./nav-links";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

/** The Studio editor (/studio/[workId], not /studio/goya) brings its own full-screen dark shell. */
const EDITOR = /^\/studio\/(?!goya(?:\/|$))[^/]+\/?$/;

/** Routes without the app chrome (prototype 01-kirish): landing, sign-in, auth callbacks, onboarding. */
const BARE = [/^\/$/, /^\/kirish/, /^\/auth\//, /^\/profil\/(yangi|ishlar)/, /^\/tashkilot\/yangi/, EDITOR];

/** Mobile (<768) bottom tab bar: the five most used destinations. */
function TabBar({ pathname, profile, signedIn }: { pathname: string; profile: ReturnType<typeof profileNav>; signedIn: boolean }) {
  const items = [...MAIN_NAV.slice(1, 5), profile];
  const showNew = useNewProject((s) => s.show);
  const plus = (
    <li key="plus" className="flex flex-1 justify-center">
      {signedIn ? (
        <button type="button" onClick={() => showNew()} aria-label="Yangi loyiha" className="-mt-4 grid size-12 place-items-center rounded-full border-4 border-obsidian bg-ivory text-ink shadow-lg">
          <Plus className="size-6" strokeWidth={2} aria-hidden />
        </button>
      ) : (
        <Link href="/kirish" aria-label="Yangi loyiha" className="-mt-4 grid size-12 place-items-center rounded-full border-4 border-obsidian bg-ivory text-ink shadow-lg">
          <Plus className="size-6" strokeWidth={2} aria-hidden />
        </Link>
      )}
    </li>
  );
  return (
    <nav data-shell="tabbar" aria-label="Pastki navigatsiya" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-[#2E2C29] bg-obsidian px-1 pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5 md:hidden">
      <ul className="flex w-full">
        {items.flatMap((n, i) => {
          const on = n.match(pathname);
          const Icon = n.icon;
          const link = (
            <li key={n.href} className="flex flex-1">
              <Link href={n.href} aria-current={on ? "page" : undefined} className={cn("flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px] font-semibold", on ? "text-white" : "text-[#9C978F]")}>
                <Icon className={cn("size-5", on && "text-violet")} strokeWidth={1.7} aria-hidden />
                {n.label}
              </Link>
            </li>
          );
          return i === 2 ? [plus, link] : [link];
        })}
      </ul>
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const user = useHeaderUser();
  // "/" is the marketing landing for guests and the home dashboard (inside the shell) for members
  const bare = pathname === "/" ? !user : BARE.some((re) => re.test(pathname));
  const dialog = user ? <NewProjectDialog /> : null;
  if (bare)
    return (
      <main className="flex min-h-dvh flex-col">
        {children}
        {dialog}
      </main>
    );
  return (
    <div className="flex min-h-dvh">
      <Sidebar user={user} />
      <div className="flex min-w-0 flex-1 flex-col px-4 pb-24 pt-4 md:px-7 md:pb-7 md:pt-[22px] xl:px-9">
        <Topbar user={user} />
        <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      </div>
      <TabBar pathname={pathname} profile={profileNav(user)} signedIn={!!user} />
      {dialog}
    </div>
  );
}
