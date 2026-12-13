import { expect, test } from "@playwright/test";
import { a11y, guard, signIn } from "./helpers";

/**
 * Platform spec §10 — the 5-minute jury demo, end to end, DEMO_MODE=true (offline-safe).
 * Two browser windows: the business (Atlas Moda) and a designer (Shahzoda). Runs first on a fresh seed.
 */
test("5-minute demo: Studio → business brief → matches → designer reply → compare + select → chat → contest → fair", async ({ browser }) => {
  test.setTimeout(420_000);
  const biz = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const des = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const bizErrors = guard(biz);
  const desErrors = guard(des);

  // 2. Studio (short): sketch → render → publish; AI tags on the profile
  await signIn(des, "shahzoda-a@seed.modalink.local", "designer", "/studio");
  await des.getByRole("button", { name: "Eskizdan render" }).click();
  await des.waitForURL(/\/studio\/[0-9a-f-]{36}/);
  await des.locator("[data-testid=sketch-panel] canvas").first().waitFor();
  await des.getByTestId("sketch-input").setInputFiles("public/demo/sketch.png");
  await expect(des.getByText("Eskiz saqlandi")).toBeVisible();
  await des.getByLabel("Qisqa tavsif").fill("adras matodan bahorgi ko'ylak, milliy naqsh");
  await des.getByRole("button", { name: "Etno", exact: true }).click();
  await des.getByRole("button", { name: "Render · 1 kredit" }).click();
  await expect(des.getByTestId("render-image")).toBeVisible();
  await des.getByRole("button", { name: "Portfolioga nashr" }).click();
  await expect(des.getByRole("dialog").getByLabel("Nom")).not.toHaveValue("Nomsiz ish");
  await des.getByRole("dialog").getByRole("button", { name: "Nashr qilish" }).click();
  await expect(des.getByText("Ishingiz Katalogda!")).toBeVisible();

  // 3. Business: verified org page, then "Taklif berish" with the demo sentence
  await signIn(biz, "atlas-moda@seed.modalink.local", "business", "/takliflar");
  await biz.goto("/t/atlas-moda");
  await expect(biz.getByText("Tasdiqlangan biznes")).toBeVisible();
  await biz.goto("/takliflar/yangi");
  await biz.getByLabel("So'rovingiz").fill("Bahor uchun milliy naqshli 5 ta ko'ylak eskizi kerak, byudjet 3 mln so'm, 2 hafta");
  await biz.getByRole("button", { name: "Brief yaratish" }).click();
  await expect(biz.getByLabel("Byudjet (so'm)")).toHaveValue("3000000");
  // 4. two clarifying questions; answer one with a chip; "AI N ta mos dizayner topdi"; publish
  await expect(biz.getByTestId("questions").getByRole("group")).toHaveCount(2);
  await biz.getByRole("button", { name: "Eskiz + AI render" }).click();
  await expect(biz.getByTestId("match-preview")).toContainText(/AI \d+ ta mos dizayner topdi/);
  await biz.getByRole("button", { name: "Taklifni e'lon qilish — bepul" }).click();
  await biz.waitForURL(/\/takliflar\/[0-9a-f-]{36}$/);
  const newOfferUrl = biz.url();
  await expect(biz.getByTestId("offer-matches")).toContainText("Shahzoda Alimova");

  // 5. Designer: notification → "Sizga N% mos" + reason → reply with the Studio work
  await des.goto("/studio");
  await des.getByTestId("bell").click();
  await des.getByRole("dialog", { name: "Bildirishnomalar" }).getByRole("button", { name: /mos taklif/ }).first().click();
  await des.waitForURL(newOfferUrl);
  await expect(des.getByText(/Sizga: \d+% mos/)).toBeVisible();
  await expect(des.getByText("Nega mos")).toBeVisible();
  await des.getByRole("button", { name: "Javob berish" }).click();
  await expect(des.getByRole("dialog").getByTestId("reply-works").locator("input:checked")).not.toHaveCount(0);
  await des.getByRole("dialog").getByLabel("Xabaringiz").fill("Studio'da adras ko'ylak tayyorladim — milliy naqshni minimal siluetda beraman.");
  await des.getByRole("dialog").getByLabel("Narx (so'm)").fill("2900000");
  await des.getByRole("dialog").getByLabel("Muddat (kun)").fill("12");
  await des.getByRole("dialog").getByRole("button", { name: "Javob yuborish" }).click();
  await expect(des.getByTestId("my-application")).toContainText("Yangi");

  // 6. Business: the seeded offer with 9 responses → AI summary + 3 cards → Malika to "Tanlandi" → chat
  await biz.goto("/takliflar");
  await biz.getByRole("link", { name: /milliy naqshli ko'ylak/i }).first().waitFor(); // client-rendered list
  for (const l of await biz.getByRole("link", { name: /milliy naqshli ko'ylak/i }).all()) {
    await l.click();
    await biz.waitForURL(/\/takliflar\/[0-9a-f-]{36}$/);
    if ((await biz.getByTestId("response-count").textContent().catch(() => "")) === "9 ta javob keldi") break;
    await biz.goto("/takliflar");
    await biz.getByRole("link", { name: /milliy naqshli ko'ylak/i }).first().waitFor();
  }
  await expect(biz.getByTestId("response-count")).toHaveText("9 ta javob keldi");
  await expect(biz.getByRole("note")).toContainText(/3 ta javob briefga eng mos\..*milliy naqshda eng kuchli.*Jasur — eng tez va arzon/);
  await expect(biz.getByTestId("compare-card")).toHaveCount(3);
  await a11y(biz);
  await biz.getByRole("tab", { name: "Kanban" }).click();
  const malika = biz.getByTestId("kanban-card").filter({ hasText: "Malika Rahimova" });
  for (let i = 0; i < 2; i++) {
    await malika.getByRole("button", { name: "Keyingi bosqichga o'tkazish" }).click();
    await biz.waitForTimeout(500);
  }
  await malika.getByRole("button", { name: "Keyingi bosqichga o'tkazish" }).click();
  await biz.waitForURL(/\/xabarlar\/[0-9a-f-]{36}$/);
  await expect(biz.getByTestId("messages")).toContainText("tanladi");
  await biz.getByLabel("Xabar matni").fill("Malika, tabriklaymiz! Ertaga 10:00 da qo'ng'iroqlashamizmi?");
  await biz.getByRole("button", { name: "Yuborish" }).click();
  await expect(biz.getByTestId("messages")).toContainText("tabriklaymiz");

  // 7. Community: Atlas Moda contest — entries and public votes; the designer votes
  await des.goto("/hamjamiyat");
  await des.getByTestId("contest-banner").click();
  await expect(des.getByTestId("entry")).toHaveCount(8);
  const entry = des.getByTestId("entry").first();
  await entry.getByRole("button", { name: "Ovoz berish" }).click();
  await expect(entry.getByRole("button", { name: "Ovozni qaytarish" })).toBeVisible();

  // 8. Fair: "AI: shu 3 biznes bilan uchrashing" → book
  await des.goto("/yarmarka");
  await expect(des.getByTestId("fair-recs")).toContainText("Atlas Moda");
  await des.getByRole("button", { name: "Uchrashuvlarni band qilish" }).click();
  await expect(des.getByTestId("my-meetings")).toBeVisible();
  await a11y(des);

  expect(bizErrors).toEqual([]);
  expect(desErrors).toEqual([]);
});
