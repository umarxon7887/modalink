import "server-only";
import { createHash } from "node:crypto";

/** Salted hash so raw IPs / user ids never reach the views table. */
export function viewerKey(parts: { userId?: string | null; ip: string; ua: string }, day: string): string {
  const salt = process.env.LOCAL_SESSION_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "modalink-views";
  const who = parts.userId ? `u:${parts.userId}` : `a:${parts.ip}|${parts.ua.slice(0, 200)}|${day}`;
  return createHash("sha256").update(`${salt}|${who}`).digest("hex").slice(0, 32);
}

export const today = () => new Date().toISOString().slice(0, 10);
