import { execSync } from "node:child_process";
import { rmSync } from "node:fs";

/** Fresh isolated local store with the 24 seed works before every run. */
export default function globalSetup() {
  rmSync(".data-e2e", { recursive: true, force: true });
  execSync("npx tsx --conditions=react-server scripts/seed.mts", {
    stdio: "inherit",
    env: { ...process.env, LOCAL_DATA_DIR: ".data-e2e", DEMO_MODE: "true", NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_ANON_KEY: "", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "", SUPABASE_SERVICE_ROLE_KEY: "" },
  });
}
