import "server-only";
import { z } from "zod";
import { getRepo } from "@/lib/data";
import { getSessionUser, type SessionUser } from "@/lib/data/session";
import type { Profile, Work } from "@/lib/data/types";

export type ErrorCode = "unauthorized" | "validation" | "ai_timeout" | "ai_failed" | "limit_reached" | "not_found" | "forbidden" | "conflict";

const STATUS: Record<ErrorCode, number> = {
  unauthorized: 401, validation: 400, ai_timeout: 504, ai_failed: 502, limit_reached: 429, not_found: 404, forbidden: 403, conflict: 409,
};

export class ApiError extends Error {
  constructor(public code: ErrorCode, public message_uz: string) {
    super(message_uz);
  }
}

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

export async function requireOwnedWork(workId: string): Promise<{ profile: Profile; work: Work }> {
  const profile = await requireProfile();
  const work = await getRepo().getWork(workId);
  if (!work) throw new ApiError("not_found", "Ish topilmadi.");
  if (work.owner_id !== profile.id) throw new ApiError("forbidden", "Bu ish sizga tegishli emas.");
  return { profile, work };
}
