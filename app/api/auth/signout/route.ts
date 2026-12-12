import { cookies } from "next/headers";
import { handle } from "@/lib/api";
import { LOCAL_COOKIE } from "@/lib/data/session";
import { supabaseEnabled } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const POST = handle(async () => {
  if (supabaseEnabled()) await (await createClient()).auth.signOut();
  (await cookies()).delete(LOCAL_COOKIE);
  return Response.json({ ok: true });
});
