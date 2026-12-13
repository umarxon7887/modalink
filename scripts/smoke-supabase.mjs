// Supabase-mode smoke test (real project from .env.local). Build + start the app first:
//   NEXT_DIST_DIR=.next-sb npx next build && NEXT_DIST_DIR=.next-sb npx next start -p 3312
// then: node --env-file=.env.local scripts/smoke-supabase.mjs   (creates and deletes one test user)
import { createRequire } from "node:module";
import path from "node:path";
const require = createRequire(path.join(process.cwd(), "package.json"));
const { createClient } = require("@supabase/supabase-js");
const { chromium } = require("playwright");

const BASE = process.env.SMOKE_BASE_URL ?? "http://localhost:3312";
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const admin = createClient(URL_, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const EMAIL = "smoke-designer@e2e.test";
const HANDLE = "smoke-dizayner";
const results = [];
const ok = (name, pass, info = "") => { results.push({ name, pass, info }); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${info ? "  — " + info : ""}`); };

async function tokenHash() {
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: EMAIL });
  if (error) throw error;
  return data.properties.hashed_token;
}

for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 1000)); }

// clean any earlier run
const { data: users } = await admin.auth.admin.listUsers({ perPage: 1000 });
for (const u of users.users.filter((u) => u.email === EMAIL)) await admin.auth.admin.deleteUser(u.id);
await admin.auth.admin.createUser({ email: EMAIL, email_confirm: true });

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.setDefaultTimeout(90_000);
page.setDefaultNavigationTimeout(90_000);
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && !/favicon|Failed to load resource.*404/.test(m.text()) && errors.push(m.text()));
try {
  // 1. anon Katalog: works + Storage images (signed URLs)
  await page.goto(`${BASE}/katalog`);
  await page.locator('a[href^="/w/"]').first().waitFor();
  const imgs = await page.$$eval('img[src*="supabase.co/storage"]', (els) => els.map((e) => ({ w: e.naturalWidth, ok: e.complete })));
  ok("Katalog loads seed works from Supabase", (await page.locator('a[href^="/w/"]').count()) > 5);
  await page.waitForTimeout(1500);
  const loaded = await page.$$eval('img[src*="supabase.co/storage"]', (els) => els.filter((e) => e.naturalWidth > 0).length);
  ok("Storage images load via signed URLs", loaded > 0, `${loaded}/${imgs.length}`);

  // 2. AI search (DEMO parse) + pgvector match_works with gte-small embeddings
  const search = page.waitForResponse((r) => r.url().endsWith("/api/search") && r.request().method() === "POST");
  await page.getByLabel("AI qidiruv").fill("yozgi zig'ir ko'ylak, pastel");
  await page.getByLabel("AI qidiruv").press("Enter");
  const sr = await (await search).json();
  ok("Katalog AI search returns results with match %", (sr.works?.length ?? 0) > 0 && sr.works.some((w) => w.score), `${sr.works?.length} works`);

  // 3. magic link sign-in (token_hash) → profile → onboarding upload → publish
  await page.context().clearCookies();
  await page.goto(`${BASE}/auth/callback?token_hash=${await tokenHash()}&type=magiclink&next=${encodeURIComponent("/profil/yangi")}`);
  await page.waitForURL(/profil\/yangi/);
  ok("Magic-link sign-in creates a session", true);
  await page.getByLabel("Ism va familiya").fill("Smoke Dizayner");
  await page.getByLabel(/handle/).fill(HANDLE);
  await page.getByRole("button", { name: "Profilni saqlash" }).click();
  await page.waitForURL(/profil\/ishlar/);
  ok("Profile created (server write with service role)", true);
  await page.getByLabel("1-ish rasmi").setInputFiles(path.join(process.cwd(), "public/demo/render.png"));
  await page.getByLabel("2-ish rasmi").setInputFiles(path.join(process.cwd(), "public/demo/sketch.png"));
  await page.getByRole("button", { name: "Yuklash va uslubni aniqlash" }).click();
  await page.getByTestId("first-works-done").waitFor({ timeout: 90_000 });
  ok("Upload → Storage, analyse, publish, style summary", (await page.getByTestId("first-works-done").innerText()).includes("2 ta ish"));
  await page.goto(`${BASE}/d/${HANDLE}`);
  const myWorks = await page.locator('a[href^="/w/"]').count();
  ok("Published works show on the profile", myWorks >= 2, `${myWorks} links`);

  const me = (await admin.from("profiles").select("id, style_summary").eq("handle", HANDLE).single()).data;
  const { data: mine } = await admin.from("works").select("id, status, embedding").eq("owner_id", me.id);
  ok("Works published with embeddings (Edge Function)", mine.length === 2 && mine.every((w) => w.status === "published" && w.embedding), `${mine.length} works`);
  ok("Style summary saved on the profile", !!me.style_summary?.styles?.length);

  // 4. RLS as a signed-in user (anon client + user JWT)
  const userClient = createClient(URL_, ANON, { auth: { persistSession: false } });
  const { error: vErr } = await userClient.auth.verifyOtp({ token_hash: await tokenHash(), type: "magiclink" });
  ok("User JWT obtained", !vErr, vErr?.message ?? "");
  const tryWrite = async (label, p) => { const { error } = await p; ok(`RLS: ${label} rejected`, !!error, error?.code ?? "NO ERROR"); };
  await tryWrite("insert into works", userClient.from("works").insert({ owner_id: me.id, title: "hack" }));
  await tryWrite("update own profile directly", userClient.from("profiles").update({ full_name: "x" }).eq("id", me.id).select().then((r) => (r.data?.length ? r : { error: r.error ?? { code: "0 rows" } })));
  await tryWrite("insert message", userClient.from("messages").insert({ conversation_id: "00000000-0000-0000-0000-000000000000", body: "x" }));
  await tryWrite("storage upload to own works folder", userClient.storage.from("works").upload(`${me.id}/x/y.png`, new Blob(["x"], { type: "image/png" })));
  const { data: otherDrafts } = await userClient.from("works").select("id").eq("status", "draft").neq("owner_id", me.id);
  ok("RLS: cannot read other users' drafts", (otherDrafts ?? []).length === 0);
  const { data: msgs } = await userClient.from("messages").select("id").limit(5);
  ok("RLS: chat messages of others hidden (no recursion error)", Array.isArray(msgs) && msgs.length === 0);
  const { data: rooms, error: roomErr } = await userClient.from("conversations").select("slug").eq("kind", "room");
  ok("Rooms readable (policy helper works)", !roomErr && (rooms?.length ?? 0) === 4, roomErr?.message ?? "");

  // 5. business pages, offers, fair in Supabase mode
  for (const p of ["/takliflar", "/hamjamiyat", "/hamjamiyat/xonalar", "/hamjamiyat/tanlovlar", "/yarmarka/yosh-dizaynerlar-2027", "/t/atlas-moda", "/d/malika-r"]) {
    const r = await page.goto(`${BASE}${p}`);
    ok(`Page ${p} renders`, r.status() === 200, String(r.status()));
  }
  const pdf = await page.request.get(`${BASE}/api/portfolio/malika-r`);
  ok("PDF portfolio from Supabase Storage", pdf.headers()["content-type"]?.includes("pdf") && (await pdf.body()).subarray(0, 4).toString() === "%PDF");
  ok("No browser console/page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
} catch (e) {
  ok("Smoke run crashed", false, String(e).slice(0, 300));
} finally {
  await browser.close();
  // cleanup: test user, its rows (cascade) and files
  const { data: us } = await admin.auth.admin.listUsers({ perPage: 1000 });
  for (const u of us.users.filter((u) => u.email === EMAIL)) {
    const { data: files } = await admin.storage.from("works").list(u.id, { limit: 100 });
    for (const f of files ?? []) {
      const { data: inner } = await admin.storage.from("works").list(`${u.id}/${f.name}`, { limit: 100 });
      if (inner?.length) await admin.storage.from("works").remove(inner.map((x) => `${u.id}/${f.name}/${x.name}`));
    }
    await admin.auth.admin.deleteUser(u.id);
  }
  console.log(`\n${results.filter((r) => r.pass).length}/${results.length} passed`);
}
