/** Turn a stored contact (Telegram link, @handle or email) into a safe href. */
export function contactHref(c: string | null | undefined): string | null {
  if (!c) return null;
  const v = c.trim();
  if (/^https:\/\/(t\.me|telegram\.me)\//i.test(v)) return v;
  if (/^@[a-z0-9_]{3,}$/i.test(v)) return `https://t.me/${v.slice(1)}`;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return `mailto:${v}`;
  if (/^https:\/\//i.test(v)) return v;
  return null;
}
