import { Briefcase, Compass, House, LayoutGrid, MessageCircle, Tent, UserRound, Users } from "lucide-react";
import type { HeaderUser } from "./header";

/** Main navigation (DESIGN-V2 §2): shared by the sidebar, the icon rail and the mobile tab bar. */
export const MAIN_NAV = [
  { href: "/", label: "Bosh sahifa", icon: House, match: (p: string) => p === "/" },
  { href: "/katalog", label: "Katalog", icon: LayoutGrid, match: (p: string) => p.startsWith("/katalog") || p.startsWith("/w/") },
  { href: "/studio", label: "Studio", icon: Compass, ai: true, match: (p: string) => p.startsWith("/studio") },
  { href: "/hamjamiyat", label: "Hamjamiyat", icon: Users, match: (p: string) => p.startsWith("/hamjamiyat") },
  { href: "/takliflar", label: "Biznes", icon: Briefcase, match: (p: string) => p.startsWith("/takliflar") || p.startsWith("/t/") || p.startsWith("/tashkilot") },
  { href: "/yarmarka", label: "Yarmarka", icon: Tent, match: (p: string) => p.startsWith("/yarmarka") },
] as const;

export const MESSAGES_NAV = { href: "/xabarlar", label: "Xabarlar", icon: MessageCircle, match: (p: string) => p.startsWith("/xabarlar") };

export function profileNav(user: HeaderUser | null | undefined) {
  const href = !user ? "/kirish" : user.role === "business" ? (user.orgSlug ? `/t/${user.orgSlug}` : "/tashkilot/yangi") : `/d/${user.handle}`;
  return {
    href,
    label: "Profil",
    icon: UserRound,
    match: (p: string) => (user ? p === href || p.startsWith(`${href}/`) || p.startsWith("/profil") : false),
  };
}
