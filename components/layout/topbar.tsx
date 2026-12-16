"use client";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, Search, Settings, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Face, Spark } from "@/components/ui/ml";
import { apiFetch, localToken } from "@/lib/api-client";
import { supabaseEnabled } from "@/lib/supabase/env";
import { cn } from "@/lib/utils";
import type { HeaderUser } from "./header";
import { Logo } from "./logo";
import { profileNav } from "./nav-links";
import { NotificationBell } from "./notification-bell";

const PLACEHOLDER: [RegExp, string][] = [
  [/^\/studio/, "Studio ichida qidirish…"],
  [/^\/hamjamiyat\/xonalar/, "Xona, fayl yoki ishtirokchini qidiring…"],
  [/^\/hamjamiyat\/tanlovlar/, "Tanlov yoki loyihani qidiring…"],
  [/^\/hamjamiyat/, "Dizayner, post yoki g'oya xonasini qidiring…"],
  [/^\/takliflar\/yangi/, "Dizayner, loyiha yoki uslubni qidiring…"],
  [/^\/takliflar\//, "Ariza yoki dizaynerni qidiring…"],
  [/^\/t\//, "Kompaniya, taklif yoki dizaynerni qidiring…"],
  [/^\/yarmarka/, "Stend, dizayner yoki tadbirni qidiring…"],
];

const POPULAR = ["Ikat motivlari", "Kapsula kolleksiya", "Ekologik moda", "Ipak", "Gender-neytral", "Upcycling"];

function useSearchHint(active: boolean) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!active || window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("shot")) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % POPULAR.length), 2500);
    return () => window.clearInterval(timer);
  }, [active]);
  return POPULAR[index];
}

const isIdeasPage = (pathname: string) => /^\/studio\/goya\/?$/.test(pathname);

export function SearchBox({ inTopbar = false }: { inTopbar?: boolean }) {
  const pathname = usePathname();
  const sp = useSearchParams();
  if (inTopbar && isIdeasPage(pathname) && !sp.get("work")) return null;
  const catalog = pathname === "/katalog" || pathname === "/katalog/";
  const query = catalog ? sp.get("q") ?? "" : "";
  return <SearchForm key={JSON.stringify([pathname, query])} initialQuery={query} catalog={catalog} pathname={pathname} />;
}

function SearchForm({ initialQuery, catalog, pathname }: { initialQuery: string; catalog: boolean; pathname: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initialQuery);
  const [focused, setFocused] = useState(false);
  const hint = useSearchHint(catalog && !q && !focused);
  const inIdeas = isIdeasPage(pathname);
  const ph = inIdeas ? "Katalogdan dizayn yoki uslub qidiring…" : PLACEHOLDER.find(([re]) => re.test(pathname))?.[1] ?? "Dizayner, ish yoki uslubni so'z bilan yozing…";
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(q.trim() ? `/katalog?q=${encodeURIComponent(q.trim())}` : "/katalog");
      }}
      className="flex h-11 min-w-0 max-w-[620px] flex-1 items-center gap-2.5 rounded-button border border-line bg-white px-3.5 text-grey-2 transition-[border-color,box-shadow] focus-within:border-violet-line focus-within:shadow-[0_0_0_4px_var(--color-violet-soft)] hover:border-violet-line"
    >
      <Search className="size-[18px] shrink-0" strokeWidth={1.7} aria-hidden />
      <input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} placeholder={catalog && !focused && !q ? hint : ph} aria-label={catalog ? "AI qidiruv" : "Global qidiruv"} className="min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-grey-2" />
      <button type="submit" aria-label={catalog ? "AI bilan qidirish" : inIdeas ? "Qidirish" : undefined} className={cn("hidden shrink-0 items-center gap-1.5 rounded-lg bg-violet-soft px-2.5 py-1 text-[12px] font-bold text-violet sm:inline-flex", inIdeas && "inline-flex")}>
        <Spark className="size-[13px]" /> <span className="hidden sm:inline">AI qidiruv</span>
      </button>
    </form>
  );
}

function AvatarMenu({ user }: { user: HeaderUser }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const qc = useQueryClient();
  const biz = user.role === "business";
  const name = biz ? (user.orgName ?? user.fullName) : user.fullName;
  const href = profileNav(user).href;
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function signOut() {
    setOpen(false);
    await apiFetch("/api/auth/signout", { method: "POST" }).catch(() => undefined);
    if (supabaseEnabled()) {
      const { createClient } = await import("@/lib/supabase/client");
      await createClient().auth.signOut().catch(() => undefined);
    }
    localToken.clear();
    qc.clear();
    router.push("/kirish");
  }

  const row = "flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-left text-[13.5px] font-semibold text-ink hover:bg-ivory";
  return (
    <div className="relative" ref={box}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={biz ? "Tashkilot sahifasi" : "Mening profilim"}
        className="block rounded-full ring-2 ring-transparent transition hover:ring-violet-line"
      >
        <Face name={name} src={biz ? (user.orgLogo ?? null) : user.avatarUrl} size={44} />
      </button>
      {open && (
        <div role="menu" className="rise absolute right-0 top-[54px] z-50 w-[248px] rounded-card border border-line bg-white p-2 shadow-pop">
          <div className="flex items-center gap-2.5 px-3 pb-2.5 pt-2">
            <Face name={name} src={biz ? (user.orgLogo ?? null) : user.avatarUrl} size={36} />
            <span className="min-w-0">
              <b className="block truncate text-[13.5px]">{name}</b>
              <span className="block truncate text-[12px] text-grey-1">{biz ? "Biznes akkaunti" : `Dizayner · ${user.creditsLeft} ta bepul render`}</span>
            </span>
          </div>
          <div className="my-1 h-px bg-line" />
          <Link role="menuitem" href={href} onClick={() => setOpen(false)} className={row}>
            <UserRound className="size-4 text-grey-1" strokeWidth={1.7} aria-hidden /> Profil
          </Link>
          <Link role="menuitem" href={biz ? href : `${href}?tahrir=1`} onClick={() => setOpen(false)} className={row}>
            <Settings className="size-4 text-grey-1" strokeWidth={1.7} aria-hidden /> Sozlamalar
          </Link>
          <button role="menuitem" type="button" onClick={signOut} className={cn(row, "text-terracotta-2")}>
            <LogOut className="size-4" strokeWidth={1.7} aria-hidden /> Chiqish
          </button>
        </div>
      )}
    </div>
  );
}

export function Topbar({ user }: { user: HeaderUser | null | undefined }) {
  const inIdeas = isIdeasPage(usePathname());
  return (
    <div data-shell="topbar" className="mb-[22px] flex items-center gap-3 md:gap-3.5">
      <Logo tone="light" compact className="md:hidden" />
      <Suspense fallback={<div className="h-11 max-w-[620px] flex-1 rounded-button border border-line bg-white" />}>
        <SearchBox inTopbar />
      </Suspense>
      <div className={cn("flex-1", !inIdeas && "max-md:hidden")} />
      {user === undefined ? (
        <div className="size-11 rounded-full bg-ivory-2" aria-hidden />
      ) : user ? (
        <>
          <span className="hidden" data-testid="credits">
            Bugun {user.creditsLeft} ta bepul render qoldi
          </span>
          <NotificationBell />
          <AvatarMenu user={user} />
        </>
      ) : (
        <Link href="/kirish" className="btn-lift inline-flex h-11 shrink-0 items-center rounded-button bg-obsidian px-5 text-[14px] font-bold text-white">
          Kirish
        </Link>
      )}
    </div>
  );
}
