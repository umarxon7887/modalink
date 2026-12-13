import { expect, test } from "@playwright/test";
import { signIn, signUp } from "./helpers";

/** Spec §10 security criteria, checked through the HTTP API (runs last: it exhausts the search rate limit). */
test("access rules: other orgs and designers cannot read or change responses; chats are members-only", async ({ page }) => {
  // the seeded Atlas Moda demo offer (9 responses)
  await signIn(page, "atlas-moda@seed.modalink.local", "business", "/takliflar");
  const links = page.getByRole("link", { name: /milliy naqshli ko'ylak/i });
  let offerId = "";
  await links.first().waitFor(); // pages render on the client: wait for the list before reading it
  for (const l of await links.all()) {
    const href = (await l.getAttribute("href"))!;
    const r = await page.request.get(`/api/offers/${href.split("/").pop()}/applications`);
    if (r.ok() && (await r.json()).responses.length === 9) {
      offerId = href.split("/").pop()!;
      break;
    }
  }
  expect(offerId).not.toBe("");
  const apps = (await (await page.request.get(`/api/offers/${offerId}/applications`)).json()).responses;
  const appId = apps[0].application.id;

  // another business (EkoModa)
  await signIn(page, "ekomoda@seed.modalink.local", "business", "/takliflar");
  expect((await page.request.get(`/api/offers/${offerId}/applications`)).status()).toBe(403);
  expect((await page.request.patch(`/api/applications/${appId}`, { data: { stage: "selected" } })).status()).toBe(403);
  // a designer
  await signIn(page, "malika-r@seed.modalink.local", "designer", "/studio");
  expect((await page.request.get(`/api/offers/${offerId}/applications`)).status()).toBe(403);
  // a designer cannot apply twice
  const again = await page.request.post(`/api/offers/${offerId}/applications`, { data: { message_uz: "yana bir bor", work_ids: [apps.find((a: { designer: { full_name: string } }) => a.designer.full_name === "Malika Rahimova").works[0].id] } });
  expect(again.status()).toBe(409);

  // chats: a stranger cannot read a direct conversation; room messages need joining
  await signIn(page, "dilnoza-k@seed.modalink.local", "designer", "/studio");
  const conv = await (await page.request.post("/api/conversations", { data: { kind: "direct", to_profile_id: apps.find((a: { designer: { full_name: string } }) => a.designer.full_name !== "Dilnoza Karimova").designer.id, text: "Salom" } })).json();
  await signUp(page, "Begona Odam", "begona-odam");
  await page.waitForURL(/\/studio$/);
  expect((await page.request.get(`/api/conversations/${conv.conversation.id}/messages`)).status()).toBe(403);
  expect((await page.request.post(`/api/conversations/${conv.conversation.id}/messages`, { data: { body: "kirib oldim" } })).status()).toBe(403);
  const rooms = await page.request.get("/hamjamiyat/xonalar");
  expect(rooms.ok()).toBe(true);
  // unauthenticated writes are rejected
  await page.context().clearCookies();
  expect((await page.request.post("/api/posts", { data: { kind: "post", body_uz: "anon" } })).status()).toBe(401);
  expect((await page.request.post("/api/offers", { data: {} })).status()).toBe(401);
});

test("AI daily limit (20) is enforced; /api/search is rate-limited per IP", async ({ page }) => {
  await signUp(page, "Limit Biznes", "limit-biznes", "business", "/kirish");
  let last = 0;
  for (let i = 0; i < 21; i++) {
    const r = await page.request.post("/api/ai/org-autofill", { data: { text: `Toshkentdagi brendmiz, ${i}-sinov tavsifi, ayollar kiyimi.` } });
    last = r.status();
    if (i < 20) expect(r.status(), `call ${i + 1}`).toBe(200);
  }
  expect(last).toBe(429);
  let limited = false;
  for (let i = 0; i < 14 && !limited; i++) {
    const r = await page.request.post("/api/search", { data: { query_uz: `noyob so'rov ${i} ${Date.now()}` } });
    limited = r.status() === 429;
  }
  expect(limited).toBe(true);
});
