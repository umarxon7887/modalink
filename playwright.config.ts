import { defineConfig, devices } from "@playwright/test";

/**
 * Demo-chain e2e (spec §10) against a production build in DEMO_MODE with an isolated local store.
 * Uses the installed Google Chrome by default (PW_CHANNEL=chromium to use Playwright's browser).
 */
const PORT = 3311;
const env = {
  DEMO_MODE: "true",
  DEMO_DELAY_MS: "300",
  LOCAL_DATA_DIR: ".data-e2e",
  NEXT_DIST_DIR: ".next-e2e",
  NEXT_PUBLIC_SUPABASE_URL: "",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
  SUPABASE_SERVICE_ROLE_KEY: "", // never let the e2e run touch a real project from .env.local
  ANTHROPIC_API_KEY: "",
  FAL_KEY: "",
  LOCAL_SESSION_SECRET: "e2e-local-session-secret-0123456789",
};

export default defineConfig({
  testDir: "e2e",
  timeout: 240_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  globalSetup: "./e2e/global-setup.ts",
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices["Desktop Chrome"],
    viewport: { width: 1440, height: 900 },
    channel: process.env.PW_CHANNEL === "chromium" ? undefined : "chrome",
    trace: "off",
    actionTimeout: 30_000,
    navigationTimeout: 30_000,
  },
  webServer: {
    command: `npx next build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/`,
    timeout: 300_000,
    reuseExistingServer: false,
    env,
  },
});
