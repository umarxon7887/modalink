import "server-only";
import { supabaseEnabled } from "@/lib/supabase/env";
import { localRepo } from "./local";
import type { Repo } from "./repo";
import { supabaseRepo } from "./supabase";

export function getRepo(): Repo {
  return supabaseEnabled() ? supabaseRepo : localRepo;
}
