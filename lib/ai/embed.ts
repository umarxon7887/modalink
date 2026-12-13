import "server-only";
import { SUPABASE_URL, supabaseEnabled } from "@/lib/supabase/env";

/**
 * English text → 384-dim gte-small vector via the Supabase Edge Function `embed` (spec §4).
 * Returns null when Supabase is not configured or the function fails; callers then use tag search.
 */
export async function embedText(text: string): Promise<number[] | null> {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseEnabled() || !key || !text.trim()) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/embed`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify({ input: text }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return null;
    const { embedding } = (await res.json()) as { embedding?: number[] };
    return Array.isArray(embedding) && embedding.length === 384 ? embedding : null;
  } catch {
    return null;
  }
}
