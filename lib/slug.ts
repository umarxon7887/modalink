import { customAlphabet } from "nanoid";

const short = customAlphabet("abcdefghijkmnpqrstuvwxyz23456789", 6);

/** "Yozgi zig'ir ko'ylak" → "yozgi-zigir-koylak-x7k2pq" */
export function makeSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[ʻʼ'`’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `${base || "ish"}-${short()}`;
}

export function isHandle(s: string): boolean {
  return /^[a-z0-9][a-z0-9-]{2,29}$/.test(s);
}
