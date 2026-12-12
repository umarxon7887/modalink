import { createHash } from "node:crypto";

/** Stable UUID for a local-mode email, so the same email always maps to the same account. */
export function localUserId(email: string): string {
  const h = createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
