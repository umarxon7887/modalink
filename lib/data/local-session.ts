import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/** HMAC-signed local-mode session cookie value: base64url("id|email").signature */
function secret(): string {
  const s = process.env.LOCAL_SESSION_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV === "production" && process.env.DEMO_MODE !== "true") {
    throw new Error("LOCAL_SESSION_SECRET is required in production");
  }
  return "dev-only-insecure-local-session-secret";
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function signSession(id: string, email: string): string {
  const payload = Buffer.from(`${id}|${email}`).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifySession(value: string | undefined): { id: string; email: string | null } | null {
  if (!value) return null;
  const [payload, sig] = value.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const got = Buffer.from(sig);
  if (expected.length !== got.length || !timingSafeEqual(expected, got)) return null;
  const [id, email] = Buffer.from(payload, "base64url").toString().split("|");
  return id ? { id, email: email || null } : null;
}

/** Local sign-in exists only for development and DEMO_MODE (platform spec §1.3). */
export const localAuthAllowed = () => process.env.NODE_ENV !== "production" || process.env.DEMO_MODE === "true";

/**
 * Local-store file URLs are signed (like Supabase signed URLs): a cross-origin <img> cannot send the
 * Bearer token, so the signature proves the API issued the URL to someone allowed to see the file.
 */
export const FILE_URL_TTL_S = 6 * 3600;

export function signFile(p: string, exp: number): string {
  return sign(`file|${p}|${exp}`);
}

export function verifyFileSig(p: string, exp: string | null, sig: string | null): boolean {
  const e = Number(exp);
  if (!sig || !Number.isFinite(e) || e * 1000 < Date.now()) return false;
  const expected = Buffer.from(signFile(p, e));
  const got = Buffer.from(sig);
  return expected.length === got.length && timingSafeEqual(expected, got);
}
