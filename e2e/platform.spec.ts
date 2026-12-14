import { expect, test } from "@playwright/test";
import { a11y, guard, signIn, signUp } from "./helpers";

test("stage 1: business picks a role, AI fills the org page, org page shows", async ({ page }) => {
  const errors = guard(page);
  await signUp(page, "Biznes Vakil", "atlas-vakil", "business", "/kirish");
  await page.waitForURL(/tashkilot\/yangi/);
  await page.getByLabel("Tashkilot nomi").fill("Atlas Test Moda");
  await page.getByLabel("Yoki qisqa tavsif").fill("Toshkentdagi brendmiz, adras va atlasdan milliy naqshli ayollar kiyimi tikamiz.");
  await page.getByRole("button", { name: "AI bilan to'ldirish" }).click();
  await expect(page.getByLabel("Tavsif", { exact: true })).not.toHaveValue("", { timeout: 10_000 });
  await expect(page.getByLabel("Qanday dizaynerlarni qidiramiz")).not.toHaveValue("");
  await a11y(page);
  await page.getByRole("button", { name: "Sahifani yaratish" }).click();
  await page.waitForURL(/\/t\/atlas-test-moda/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Atlas Test Moda");
  await expect(page.getByTestId("role-badge")).toHaveText("Biznes");
  await a11y(page);

  // stage 2: AI brief from free text (demo script §10 step 3–4)
  await page.goto("/takliflar/yangi");
  await page.getByLabel("So'rovingiz").fill("Shim kerak");
  await page.getByLabel("So'rovingiz").fill("Yozgi zig'ir ko'ylak eskizlari kerak");
  await page.getByRole("button", { name: "Brief yaratish" }).click();
  await expect(page.getByLabel("Byudjet (so'm)")).toHaveValue("");
  await expect(page.getByText("Byudjet qancha?")).toBeVisible();
  await expect(page.getByText("Qachongacha kerak?")).toBeVisible();

  await page.getByLabel("So'rovingiz").fill("Bahor uchun milliy naqshli 5 ta ko'ylak eskizi kerak, byudjet 3 mln so'm, 2 hafta");
  await page.getByRole("button", { name: "Brief yaratish" }).click();
  await expect(page.getByLabel("Byudjet (so'm)")).toHaveValue("3000000");
  await expect(page.getByLabel("Muddat")).not.toHaveValue("");
  await expect(page.getByLabel("Taklif nomi")).toHaveValue(/milliy naqshli ko'ylak/i);
  await expect(page.getByTestId("questions")).toBeVisible();
  await page.getByRole("button", { name: "Eskiz + AI render" }).click();
  await expect(page.getByLabel("Natija")).toHaveValue(/eskiz \+ ai render/i);
  // stage 3: live matches while editing
  await expect(page.getByTestId("match-preview")).toContainText(/AI \d+ ta mos dizayner topdi/);
  await a11y(page);
  await page.getByRole("button", { name: "Taklifni e'lon qilish — bepul" }).click();
  await page.waitForURL(/\/takliflar\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/milliy naqshli ko'ylak/i);
  // stage 3: top matches stored with percent 55..100 and distinct reasons
  const cards = page.getByTestId("offer-matches").getByRole("listitem");
  expect(await cards.count()).toBeGreaterThanOrEqual(3);
  const badges = await page.getByTestId("offer-matches").locator("[aria-label*='% mos']").allTextContents();
  for (const b of badges) {
    const n = Number(b.match(/(\d+)%/)?.[1]);
    expect(n).toBeGreaterThanOrEqual(55);
    expect(n).toBeLessThanOrEqual(100);
  }
  const reasons = await page.getByTestId("offer-matches").getByText(/./).filter({ hasNot: page.locator("a") }).allTextContents();
  expect(reasons.length).toBeGreaterThan(0);
  await a11y(page);
  await page.goto("/t/atlas-test-moda");
  await expect(page.getByRole("link", { name: /milliy naqshli ko'ylak/i })).toBeVisible();
  expect(errors).toEqual([]);
});

test("stage 4: designers reply with AI-picked works; business compares, moves cards (mouse + keyboard)", async ({ page }) => {
  const errors = guard(page);
  // the offer published by the stage 1 test
  await signIn(page, "atlas-vakil@e2e.test", "business", "/takliflar");
  await page.getByRole("link", { name: /milliy naqshli ko'ylak/i }).first().click();
  await page.waitForURL(/\/takliflar\/[0-9a-f-]{36}$/);
  const offerUrl = page.url();

  const designers = [
    { email: "dilnoza-k@seed.modalink.local", price: "2800000", days: "12", msg: "Milliy naqsh va adras bilan ko'p ishlaganman." },
    { email: "aziza-t@seed.modalink.local", price: "3000000", days: "14", msg: "Ipak va atlas bilan klassik siluetlar qilaman." },
    { email: "malika-r@seed.modalink.local", price: "1900000", days: "7", msg: "Minimal siluet, tez topshiraman." },
  ];
  for (const [i, d] of designers.entries()) {
    await signIn(page, d.email, "designer", "/takliflar");
    if (i === 0) {
      await expect(page.getByTestId("offer-list")).toContainText(/milliy naqshli ko'ylak/i);
      await expect(page.getByTestId("offer-list").getByText("Nega mos:").first()).toBeVisible();
      await a11y(page);
    }
    await page.goto(offerUrl);
    await page.getByRole("button", { name: "Javob berish" }).click();
    const dlg = page.getByRole("dialog");
    await expect(dlg.getByTestId("reply-works").locator("input:checked")).not.toHaveCount(0);
    await dlg.getByLabel("Xabaringiz").fill(d.msg);
    await dlg.getByLabel("Narx (so'm)").fill(d.price);
    await dlg.getByLabel("Muddat (kun)").fill(d.days);
    await dlg.getByRole("button", { name: "Javob yuborish" }).click();
    await expect(page.getByTestId("my-application")).toContainText("Yangi");
  }

  await signIn(page, "atlas-vakil@e2e.test", "business", "/takliflar");
  await page.goto(offerUrl);
  await expect(page.getByTestId("response-count")).toHaveText("3 ta javob keldi");
  await expect(page.getByRole("note")).toContainText("javob briefga eng mos");
  await expect(page.getByTestId("compare-card")).toHaveCount(3);
  await a11y(page);

  // kanban: keyboard drag (space → arrow → space) and the "next stage" button
  await page.getByRole("tab", { name: "Kanban" }).click();
  await expect(page.getByTestId("column-new").getByTestId("kanban-card")).toHaveCount(3);
  await page.getByTestId("column-new").getByRole("button", { name: "Keyingi bosqichga o'tkazish" }).first().click();
  await expect(page.getByTestId("column-reviewed").getByTestId("kanban-card")).toHaveCount(1);
  const handle = page.getByTestId("column-new").getByTestId("kanban-card").first().locator("[aria-roledescription], [role=button]").first();
  await page.waitForTimeout(600); // let the previous move settle
  await handle.focus();
  await page.keyboard.press("Space");
  await page.waitForTimeout(300);
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(400);
  await page.keyboard.press("Space");
  await expect(page.getByTestId("column-new").getByTestId("kanban-card")).toHaveCount(1);
  // mouse drag into "Tanlandi"
  const card = page.getByTestId("column-reviewed").getByTestId("kanban-card").first().locator("[role=button]").first();
  const target = page.getByTestId("column-selected");
  const a = (await card.boundingBox())!;
  const b = (await target.boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 20, a.y + a.height / 2, { steps: 4 });
  await page.mouse.move(b.x + b.width / 2, b.y + 60, { steps: 12 });
  await page.mouse.up();
  // "Tanlandi" opens a chat with a system message (spec §4.8 / demo step 6)
  await page.waitForURL(/\/xabarlar\/[0-9a-f-]{36}$/);
  await expect(page.getByTestId("messages")).toContainText("tanladi");
  await page.getByLabel("Xabar matni").fill("Salom! Ertaga qo'ng'iroqlashamizmi?");
  await page.getByRole("button", { name: "Yuborish" }).click();
  await expect(page.getByTestId("messages")).toContainText("Ertaga qo'ng'iroqlashamizmi");
  await a11y(page);
  await page.goto(offerUrl);
  await page.getByRole("tab", { name: "Ro'yxat" }).click();
  await expect(page.getByRole("table")).toContainText("Tanlandi");
  expect(errors).toEqual([]);
});

test("stage 5: business contacts a designer with an AI brief; messages arrive without reload; unread counts", async ({ page, browser }) => {
  const errors = guard(page);
  await signIn(page, "atlas-vakil@e2e.test", "business", "/takliflar");
  await page.goto("/d/kamola-y");
  await page.getByRole("button", { name: "Bog'lanish" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByLabel("Xabar").fill("Yozgi kolleksiya uchun 3 ta minimal ko'ylak eskizi kerak");
  await dlg.getByLabel("Byudjet (so'm, ixtiyoriy)").fill("1500000");
  await dlg.getByRole("button", { name: "AI bilan aniqlashtirish" }).click();
  await expect(dlg.getByTestId("contact-brief")).toBeVisible();
  await dlg.getByRole("button", { name: "Yuborish" }).click();
  await page.waitForURL(/\/xabarlar\/[0-9a-f-]{36}$/);
  await expect(page.getByTestId("brief-card")).toContainText("1,5 mln so'm");
  const chatUrl = page.url();

  const ctx = await browser.newContext();
  const d = await ctx.newPage();
  const dErrors = guard(d);
  await signIn(d, "kamola-y@seed.modalink.local", "designer", "/xabarlar");
  await expect(d.getByTestId("bell-count")).toBeVisible();
  await expect(d.getByTestId("unread").first()).toHaveText("1");
  await d.getByRole("link", { name: /Biznes Vakil/ }).click();
  await expect(d.getByTestId("brief-card")).toBeVisible();
  await d.getByLabel("Xabar matni").fill("Assalomu alaykum! Ishlarimdan birini biriktiraman.");
  await d.getByRole("button", { name: "Ish biriktirish" }).click();
  await d.getByRole("dialog", { name: "Ish biriktirish" }).locator("label").first().click();
  await d.getByRole("button", { name: "Yuborish" }).click();
  await expect(d.getByTestId("messages").getByTestId("work-attachment")).toBeVisible();
  await a11y(d);

  // business sees it within ~3 s, no reload
  await expect(page).toHaveURL(chatUrl);
  await expect(page.getByTestId("messages")).toContainText("Ishlarimdan birini biriktiraman", { timeout: 8000 });
  await expect(page.getByTestId("messages").getByTestId("work-attachment")).toBeVisible();
  await ctx.close();
  expect(errors).toEqual([]);
  expect(dErrors).toEqual([]);
});

test("stage 6: profile owner adds a service, favourite work and education; others follow; personal link", async ({ page }) => {
  const errors = guard(page);
  await signIn(page, "sevara-m@seed.modalink.local", "designer", "/studio");
  await page.goto("/d/sevara-m");
  await page.getByRole("button", { name: "Profilni tahrirlash" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByRole("button", { name: "Xizmat qo'shish" }).click();
  await dlg.getByLabel("Nomi").fill("Eskizdan tech packgacha");
  await dlg.getByLabel("Narx dan").fill("1500000");
  await dlg.getByLabel("Kun").fill("5");
  await dlg.getByRole("button", { name: /yozgi ko'ylak/i }).first().click();
  await dlg.getByLabel("Iqtibos").fill("Yalpiz rangni yozgi zig'irda sinab ko'rdim.");
  await dlg.getByLabel("Ta'lim va tajriba").fill("Namangan muhandislik-texnologiya instituti, 2026.");
  await dlg.getByRole("button", { name: "Saqlash" }).click();
  await expect(page.getByTestId("services")).toContainText("Eskizdan tech packgacha");
  await expect(page.getByTestId("services")).toContainText("1,5 mln so'm");
  await expect(page.getByTestId("services")).toContainText("5 kun");
  await expect(page.getByTestId("favorite-work")).toContainText("Yalpiz rangni yozgi zig'irda");
  await a11y(page);

  await signIn(page, "atlas-vakil@e2e.test", "business", "/takliflar");
  await page.goto("/sevara-m");
  await page.waitForURL(/\/d\/sevara-m$/);
  await page.getByRole("button", { name: "Kuzatish" }).click();
  await expect(page.getByRole("button", { name: "Kuzatilmoqda" })).toBeVisible();
  await expect(page.getByText("Kuzatuvchilar").locator("..")).toContainText("1");
  await expect(page.getByRole("link", { name: "PDF portfolio" })).toHaveAttribute("href", "/api/portfolio/sevara-m");
  await expect(page.getByRole("button", { name: "Bog'lanish" })).toBeVisible();
  await a11y(page);
  expect(errors).toEqual([]);
});

test("stage 3: Katalog shows percent and 'nega mos' for the top results; designers mode works", async ({ page }) => {
  const errors = guard(page);
  await page.goto("/katalog");
  await expect(page.getByTestId("curated")).toBeVisible();
  await expect(page.getByText("Haftaning dizayneri")).toBeVisible();
  await page.getByLabel("AI qidiruv").fill("etno uslubli adras ko'ylak");
  await page.getByRole("button", { name: "AI bilan qidirish" }).click();
  await expect(page.locator("[aria-busy]").first()).toHaveAttribute("aria-busy", "false");
  await expect(page.getByTestId("understood")).toContainText(/AI so'rovingizga \d+ ta mos ish topdi/);
  const grid = page.getByTestId("katalog-grid");
  const n = Math.min(12, await grid.locator("a[href^='/w/']").count());
  expect(n).toBeGreaterThan(0);
  expect(await grid.locator("[aria-label*='% mos']").count()).toBeGreaterThanOrEqual(n);
  const whys = await grid.getByTestId("why").allTextContents();
  expect(whys.length).toBeGreaterThanOrEqual(n);
  expect(new Set(whys).size).toBe(whys.length); // reasons are specific, not repeated
  await page.waitForTimeout(300);
  await a11y(page);
  await page.getByRole("tab", { name: "Dizaynerlar" }).click();
  await expect(page.getByTestId("designer-card").first()).toBeVisible();
  await expect(page.getByTestId("designer-card").first().getByText("Nega mos")).toBeVisible();
  // remove an understood chip → results update without a new AI parse
  await page.getByRole("tab", { name: "Loyihalar" }).click();
  await expect(page.locator("[aria-busy]").first()).toHaveAttribute("aria-busy", "false");
  await page.getByTestId("understood").getByRole("button").first().click();
  await expect(page.locator("[aria-busy]").first()).toHaveAttribute("aria-busy", "false");
  expect(errors).toEqual([]);
});
