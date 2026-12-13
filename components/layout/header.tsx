"use client";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";

export interface HeaderUser {
  fullName: string;
  handle: string;
  avatarUrl: string | null;
  creditsLeft: number;
  role: "designer" | "business";
  orgSlug: string | null;
  orgName?: string | null;
  orgLogo?: string | null;
  city?: string | null;
}

/**
 * Signed-in user for the app shell (sidebar, top bar). Key ["page", …] so useAppRouter().refresh()
 * reloads it (credits counter). `undefined` while loading, `null` when signed out.
 */
export function useHeaderUser(): HeaderUser | null | undefined {
  const { data, isPending } = useQuery({
    queryKey: ["page", "header"],
    queryFn: async () => {
      const res = await apiFetch("/api/page-data/header");
      return res.ok ? (((await res.json()).data?.user as HeaderUser | null) ?? null) : null;
    },
  });
  return isPending ? undefined : (data ?? null);
}

/** Where "Profil" points: designer profile, the business's organisation page, or onboarding. */
export const profileHref = (u: HeaderUser) => (u.role === "business" ? (u.orgSlug ? `/t/${u.orgSlug}` : "/tashkilot/yangi") : `/d/${u.handle}`);
