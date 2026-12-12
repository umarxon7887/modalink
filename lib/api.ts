import "server-only";
import { z } from "zod";
import { getRepo } from "@/lib/data";
import { getSessionUser, type SessionUser } from "@/lib/data/session";
import type { Organization, Profile, Work } from "@/lib/data/types";

export { ApiError, type ErrorCode } from "./api-error";
import { ApiError, type ErrorCode } from "./api-error";

const STATUS: Record<ErrorCode, number> = {
  unauthorized: 401, validation: 400, ai_timeout: 504, ai_failed: 502, limit_reached: 429, not_found: 404, forbidden: 403, conflict: 409,
  forbidden_role: 403, already_exists: 409, closed: 409, vote_limit: 429,
};


/** Spec §7 error format: {error:{code, message_uz}} */
export function errorResponse(code: ErrorCode, message_uz: string) {
  return Response.json({ error: { code, message_uz } }, { status: STATUS[code] });
}

export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof ApiError) return errorResponse(e.code, e.message_uz);
      if (e instanceof z.ZodError) return errorResponse("validation", "Ma'lumotlar noto'g'ri to'ldirilgan.");
      console.error("[api]", e);
      return errorResponse("ai_failed", "Kutilmagan xato yuz berdi. Qaytadan urinib ko'ring.");
    }
  };
}

export async function parseJson<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  const body = await req.json().catch(() => {
    throw new ApiError("validation", "So'rov JSON formatida bo'lishi kerak.");
  });
  return schema.parse(body);
}

export async function requireUser(): Promise<SessionUser> {
  const u = await getSessionUser();
  if (!u) throw new ApiError("unauthorized", "Avval tizimga kiring.");
  return u;
}

export async function requireProfile(): Promise<Profile> {
  const u = await requireUser();
  const p = await getRepo().getProfile(u.id);
  if (!p) throw new ApiError("unauthorized", "Avval profilingizni to'ldiring.");
  return p;
}

export async function requireOwnedWork(workId: string, opts: { ownerOnly?: boolean } = {}): Promise<{ profile: Profile; work: Work }> {
  const profile = await requireProfile();
  const work = await getRepo().getWork(workId);
  if (!work) throw new ApiError("not_found", "Ish topilmadi.");
  // shared Studio work (spec §4.5b "Birgalikdagi loyiha"): collaborators view and add versions; only the owner publishes
  const collaborator = !opts.ownerOnly && (work.collaborators ?? []).includes(profile.id);
  if (work.owner_id !== profile.id && !collaborator) throw new ApiError("forbidden", "Bu ish sizga tegishli emas.");
  return { profile, work };
}

/** Platform spec §0.2: role gate (designer | business). */
export async function requireRole(role: Profile["role"]): Promise<Profile> {
  const p = await requireProfile();
  if ((p.role ?? "designer") !== role) {
    throw new ApiError("forbidden_role", role === "business" ? "Bu amal faqat biznes akkauntlari uchun." : "Bu amal faqat dizaynerlar uchun.");
  }
  return p;
}

/** The signed-in user must be a member of the organization. */
export async function requireOrgMember(orgId: string): Promise<{ profile: Profile; org: Organization }> {
  const profile = await requireProfile();
  const repo = getRepo();
  const org = await repo.getOrg(orgId);
  if (!org) throw new ApiError("not_found", "Tashkilot topilmadi.");
  const members = await repo.listOrgMembers(orgId);
  if (!members.some((m) => m.user_id === profile.id)) throw new ApiError("forbidden", "Siz bu tashkilot a'zosi emassiz.");
  return { profile, org };
}

/** The business user's first organization (MVP: one org per business account). */
export async function requireMyOrg(): Promise<{ profile: Profile; org: Organization }> {
  const profile = await requireRole("business");
  const repo = getRepo();
  const [m] = await repo.listMemberships(profile.id);
  const org = m ? await repo.getOrg(m.org_id) : null;
  if (!org) throw new ApiError("not_found", "Avval tashkilot sahifasini yarating.");
  return { profile, org };
}
