"use client";
import { Bell, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Face, Spark } from "@/components/ui/ml";
import { cn } from "@/lib/utils";
import type { HeaderUser } from "./header";
import { Logo } from "./logo";
import { MAIN_NAV, MESSAGES_NAV, profileNav } from "./nav-links";
import { useBell, useNotifications } from "./notification-bell";

const item =
  "group relative flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px] font-medium text-[#CFCAC2] transition-[background-color,color,transform] duration-200 hover:translate-x-[3px] hover:bg-[#262421] hover:text-white max-xl:justify-center max-xl:px-0";
const itemOn = "bg-[#2C2A27] font-bold text-white hover:translate-x-0 hover:bg-[#2C2A27]";

function Count({ n }: { n: number }) {
  if (!n) return null;
  return <span className="ml-auto rounded-pill bg-violet px-[7px] py-px text-[11px] font-bold text-white max-xl:absolute max-xl:right-1 max-xl:top-0.5">{n > 99 ? "99+" : n}</span>;
}

function NavLink({ href, label, icon: Icon, on, children }: { href: string; label: string; icon: React.ElementType; on: boolean; children?: React.ReactNode }) {
  return (
    <Link href={href} aria-current={on ? "page" : undefined} title={label} className={cn(item, on && itemOn)}>
      <Icon className={cn("size-[18px] shrink-0", on && "text-violet")} strokeWidth={1.7} aria-hidden />
      <span className="max-xl:sr-only">{label}</span>
      {children}
    </Link>
  );
}

/** Dark sticky sidebar (248px ≥1280, icon rail 76px between 768 and 1279, hidden below 768). */
export function Sidebar({ user }: { user: HeaderUser | null | undefined }) {
  const pathname = usePathname();
  const { unread, unreadMessages } = useNotifications(!!user);
  const toggleBell = useBell((s) => s.toggle);
  const prof = profileNav(user);
  const [askOpen, setAskOpen] = useState(false);

  return (
    <aside data-shell="sidebar" className="sticky top-0 hidden h-dvh w-[76px] shrink-0 flex-col overflow-y-auto bg-obsidian px-3 pb-5 pt-7 text-[#EDEAE4] scrollbar-none md:flex xl:w-[248px] xl:px-[18px]" aria-label="Yon panel">
      <div className="px-2.5 max-xl:flex max-xl:justify-center max-xl:px-0">
        <Logo className="max-xl:hidden" />
        <Logo compact className="xl:hidden" />
        <p className="mt-1.5 whitespace-nowrap text-[10px] font-semibold tracking-[0.12em] text-[#9C978F] max-xl:hidden">DESIGN · CONNECT · CREATE</p>
      </div>

      <nav aria-label="Asosiy navigatsiya" className="mt-[30px] flex flex-col gap-0.5">
        {MAIN_NAV.map((n) => (
          <NavLink key={n.href} href={n.href} label={n.label} icon={n.icon} on={n.match(pathname)}>
            {"ai" in n && n.ai && <span className="ml-auto rounded-md border border-[#4A3E6E] px-1.5 text-[10.5px] font-bold text-[#B9A6EC] max-xl:hidden">AI</span>}
          </NavLink>
        ))}
        <div className="mx-2 my-3.5 h-px bg-[#2E2C29]" />
        <NavLink href={MESSAGES_NAV.href} label={MESSAGES_NAV.label} icon={MESSAGES_NAV.icon} on={MESSAGES_NAV.match(pathname)}>
          <Count n={unreadMessages} />
        </NavLink>
        {user && (
          <button type="button" onClick={toggleBell} data-bell-toggle title="Bildirishnomalar" className={cn(item, "w-full text-left")}>
            <Bell className="size-[18px] shrink-0" strokeWidth={1.7} aria-hidden />
            <span className="max-xl:sr-only">Bildirishnomalar</span>
            <Count n={unread} />
          </button>
        )}
        <NavLink href={prof.href} label={prof.label} icon={prof.icon} on={prof.match(pathname)} />
      </nav>

      <div className="mt-auto pt-6 max-xl:hidden">
        <div className="rounded-2xl border border-[#34312D] bg-[#22201E] p-4">
          <p className="flex items-center gap-2 text-[14px] font-bold text-white">
            <Spark className="text-[#B9A6EC]" /> AI yordamchi
          </p>
          <p className="mb-3 mt-1.5 text-[12.5px] leading-snug text-[#A8A39B]">Portfolio, brief yoki taklif bo&apos;yicha savol bering — javob shu yerda.</p>
          <button type="button" onClick={() => setAskOpen(true)} className="btn-violet btn-lift h-[34px] w-full rounded-[10px] bg-violet text-[13px] font-bold text-white">
            Savol berish
          </button>
        </div>
      </div>
      <button type="button" onClick={() => setAskOpen(true)} aria-label="AI yordamchi" className="mx-auto mt-auto grid size-11 shrink-0 place-items-center rounded-xl border border-[#34312D] bg-[#22201E] text-[#B9A6EC] xl:hidden">
        <Spark />
      </button>

      <SidebarUser user={user} />
      <AskDialog open={askOpen} onOpenChange={setAskOpen} user={user} />
    </aside>
  );
}

function SidebarUser({ user }: { user: HeaderUser | null | undefined }) {
  if (user === undefined) return <div className="mt-4 h-11 shrink-0" />;
  if (!user)
    return (
      <Link href="/kirish" className="mt-4 flex shrink-0 items-center justify-center rounded-[10px] border border-[#34312D] py-2.5 text-[13px] font-bold text-white hover:bg-[#262421]">
        Kirish
      </Link>
    );
  const biz = user.role === "business";
  const name = biz ? (user.orgName ?? user.fullName) : user.fullName;
  return (
    <Link href={profileNav(user).href} className="mt-4 flex shrink-0 items-center gap-2.5 rounded-xl px-1.5 py-1 transition-colors hover:bg-[#22201E] max-xl:justify-center">
      <Face name={name} src={biz ? (user.orgLogo ?? null) : user.avatarUrl} size={36} />
      <span className="min-w-0 max-xl:hidden">
        <b className="block truncate text-[13.5px] text-white">{name}</b>
        <span className="block truncate text-[12px] text-[#9C978F]">
          <span data-testid="role-badge">{biz ? "Biznes" : "Dizayner"}</span>
          {biz ? " akkaunti" : user.city ? ` · ${user.city}` : ""}
        </span>
      </span>
    </Link>
  );
}

const ASK = {
  designer: [
    { q: "Portfoliomni qanday kuchaytiraman?", href: "/studio", a: "Studio'da 3–5 ta ishni AI render bilan to'ldiring — AI uslub xulosasi avtomatik paydo bo'ladi." },
    { q: "Menga mos takliflar qaerda?", href: "/takliflar", a: "Biznes bo'limida \"Sizga mos\" ro'yxati uslubingiz bo'yicha saralangan." },
    { q: "Hamkor dizayner topish", href: "/hamjamiyat", a: "Hamjamiyatdagi AI hamkor tavsiyasi sizni to'ldiradigan dizaynerlarni ko'rsatadi." },
  ],
  business: [
    { q: "Brif yozishga yordam ber", href: "/takliflar/yangi", a: "Oddiy matn yozing — AI uni kategoriya, byudjet va muddatli professional brifga aylantiradi." },
    { q: "Mos dizaynerni qanday topaman?", href: "/katalog", a: "Katalogda so'z bilan yozing: \"ikat naqshli oversize kurtka\" — AI natijani mos foizi bilan beradi." },
    { q: "Javoblarni solishtirish", href: "/takliflar", a: "Taklif sahifasida AI solishtirish portfolio, uslub va narxni yonma-yon ko'rsatadi." },
  ],
};

function AskDialog({ open, onOpenChange, user }: { open: boolean; onOpenChange: (o: boolean) => void; user: HeaderUser | null | undefined }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const list = ASK[user?.role === "business" ? "business" : "designer"];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="AI yordamchi" description="Tez savollar yoki so'z bilan qidiruv — demo rejimda javoblar tayyor shablondan.">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!q.trim()) return;
            onOpenChange(false);
            router.push(`/katalog?q=${encodeURIComponent(q.trim())}`);
          }}
          className="flex h-12 items-center gap-2 rounded-button border border-line bg-white px-3 focus-within:border-violet-line focus-within:shadow-[0_0_0_4px_var(--color-violet-soft)]"
        >
          <Search className="size-[18px] text-grey-2" strokeWidth={1.7} aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Masalan: ikat naqshli kapsula uchun dizayner" aria-label="AI yordamchiga savol" className="min-w-0 flex-1 bg-transparent text-[14px] outline-none" />
          <button type="submit" className="btn-violet rounded-[9px] bg-violet px-3 py-1.5 text-[12.5px] font-bold text-white">
            So&apos;rash
          </button>
        </form>
        <ul className="mt-4 space-y-2.5">
          {list.map((x) => (
            <li key={x.q}>
              <Link href={x.href} onClick={() => onOpenChange(false)} className="aibox block p-4 transition-transform hover:-translate-y-0.5">
                <span className="flex items-center gap-2 text-[13.5px] font-bold text-violet-2">
                  <Spark className="size-3.5 text-violet" /> {x.q}
                </span>
                <span className="mt-1 block text-[13px] text-grey-1">{x.a}</span>
              </Link>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
