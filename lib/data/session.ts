import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { HeaderUser } from "@/components/layout/header";
import { creditsLeft } from "@/lib/credits";
import { supabaseEnabled } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { getRepo } from "./index";
import { localAuthAllowed, verifySession } from "./local-session";
import type { Profile } from "./types";

export { localUserId } from "./local-id";

export const LOCAL_COOKIE = "ml_uid";

export interface SessionUser {
  id: string;
  email: string | null;
}

/** `Authorization: Bearer <token>`: how the static frontend (another origin, no cookies) authenticates. */
async function bearerToken(): Promise<string | null> {
  try {
    const h = (await headers()).get("authorization");
    const m = h?.match(/^Bearer\s+(\S+)$/i);
    return m ? m[1] : null;
  } catch {
    return null; // outside a request scope
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const token = await bearerToken();
  if (supabaseEnabled()) {
    const sb = await createClient();
    const { data } = token ? await sb.auth.getUser(token) : await sb.auth.getUser();
    return data.user ? { id: data.user.id, email: data.user.email ?? null } : null;
  }
  if (!localAuthAllowed()) return null;
  if (token) return verifySession(token);
  const store = await cookies();
  return verifySession(store.get(LOCAL_COOKIE)?.value);
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const u = await getSessionUser();
  return u ? getRepo().getProfile(u.id) : null;
}

/** For pages that need a signed-in designer with a profile. */
export async function requireProfilePage(next: string): Promise<Profile> {
  const u = await getSessionUser();
  if (!u) redirect(`/kirish?next=${encodeURIComponent(next)}`);
  const p = await getRepo().getProfile(u.id);
  if (!p) redirect(`/profil/yangi?next=${encodeURIComponent(next)}`);
  return p;
}

export async function getHeaderUser(): Promise<HeaderUser | null> {
  const p = await getCurrentProfile().catch(() => null);
  if (!p) return null;
  let org: { slug: string; name: string; logo_url: string | null } | null = null;
  if (p.role === "business") {
    const [m] = await getRepo().listMemberships(p.id);
    org = m ? await getRepo().getOrg(m.org_id) : null;
  }
  return {
    fullName: p.full_name,
    handle: p.handle,
    avatarUrl: p.avatar_url,
    creditsLeft: creditsLeft(p.credits_used_today, p.credits_reset_at),
    role: p.role === "business" ? "business" : "designer",
    orgSlug: org?.slug ?? null,
    orgName: org?.name ?? null,
    orgLogo: org?.logo_url ?? null,
    city: p.city,
  };
}
