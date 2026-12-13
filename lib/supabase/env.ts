export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
/** Legacy anon JWT or the newer publishable key (sb_publishable_…): both work with supabase-js. */
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
/** True when Supabase is configured; otherwise the app runs on the local demo store. */
export const supabaseEnabled = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
