import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/** Spec §10 demo scenario, end to end with DEMO_MODE=true (offline-safe). */

const SKETCH = "public/demo/sketch.png";

function guard(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("response", (r) => r.status() >= 500 && errors.push(`${r.status()} ${r.url()}`));
  return errors;
}

async function a11y(page: Page) {
  const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const serious = res.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ") + " " + (n.failureSummary ?? "").split("\n").slice(1, 2).join("")).join(" | ")}`)).toEqual([]);
}

async function signUp(page: Page, name: string, handle: string) {
  await page.goto("/studio");
  await expect(page).toHaveURL(/\/kirish/);
  await page.getByLabel("Email").fill(`${handle}@e2e.test`);
  await page.getByRole("button", { name: "Kirish", exact: true }).last().click();
  await page.waitForURL(/profil\/yangi/);
  await page.getByLabel("Ism va familiya").fill(name);
  await page.getByLabel(/handle/).fill(handle);
  await page.getByRole("button", { name: "Profilni saqlash" }).click();
  await page.waitForURL(/\/studio$/);
}

async function newRender(page: Page) {
  await page.getByRole("button", { name: "Eskizdan render" }).click();
  await page.waitForURL(/\/studio\/[0-9a-f-]{36}\?tool=render/);
  await page.locator("[data-testid=sketch-panel] canvas").first().waitFor();
  await page.getByTestId("sketch-input").setInputFiles(SKETCH);
  await expect(page.getByText("Eskiz saqlandi")).toBeVisible();
  await page.getByLabel("Qisqa tavsif").fill("zig'ir matodan yozgi ko'ylak, pastel");
  await page.getByRole("button", { name: "Minimal", exact: true }).click();
  await page.getByRole("button", { name: "Render · 1 kredit" }).click();
  await expect(page.getByTestId("render-image")).toBeVisible({ timeout: 30_000 });
}

test("demo chain: sign up → render → variants → brush → advisor → publish → Katalog", async ({ page, browser }) => {
  const errors = guard(page);

  // 1. sign up, profile, land on /studio (AC1)
  await signUp(page, "Dilfuza Demo", "dilfuza-demo");
  await expect(page.getByRole("heading", { name: /Salom, Dilfuza/ })).toBeVisible();
  await expect(page.getByText("Hali ish yo'q. Birinchi eskizingizni yuklang")).toBeVisible();
  await a11y(page);

  // 2–3. upload sketch, describe, render; compare slider (AC2, AC3)
  await newRender(page);
  await expect(page.getByText("AI · 1-variant")).toBeVisible();
  await page.getByRole("button", { name: "Oldin / keyin" }).click();
  await expect(page.getByLabel("Oldin va keyin taqqoslash")).toBeVisible();
  await page.getByRole("button", { name: "Oldin / keyin" }).click();

  // refresh keeps the work (AC2)
  await page.reload();
  await expect(page.getByTestId("render-image")).toBeVisible();

  // 4. variants: national blue-gold + pastel → 4 in one click, star, make main (AC4)
  await page.getByRole("tab", { name: "Variantlar" }).click();
  await page.getByRole("button", { name: /Milliy: ko'k-oltin/ }).click();
  await page.getByRole("button", { name: /^Pastel/ }).click();
  await page.getByRole("button", { name: "4 ta variant yaratish · 4 kredit" }).click();
  await expect(page.getByRole("list", { name: "Variantlar" }).getByRole("listitem")).toHaveCount(4);
  await page.getByRole("button", { name: "Tanlash (yulduzcha)" }).first().click();
  await page.getByRole("button", { name: "Asosiy qilish" }).first().click();
  await expect(page.getByRole("button", { name: "Asosiy", exact: true })).toBeVisible();

  // 5. brush: mark the sleeve, "uzun yeng", compare opens; Qaytarish undoes (AC5, AC6)
  await page.keyboard.press("b");
  const mask = page.getByTestId("mask-canvas");
  await expect(mask).toBeVisible();
  const box = (await mask.boundingBox())!;
  const s = box.width / 1024;
  await page.mouse.move(box.x + 680 * s, box.y + 250 * s);
  await page.mouse.down();
  for (let i = 0; i < 12; i++) await page.mouse.move(box.x + (680 + i * 3) * s, box.y + (250 + i * 8) * s);
  await page.mouse.up();
  await page.getByLabel("Belgilangan joyni nima qilamiz?").fill("uzun yeng");
  await page.getByRole("button", { name: "Qo'llash · 1 kredit", exact: true }).click();
  await expect(page.getByText("Belgilangan joy o'zgartirildi")).toBeVisible();
  await expect(page.getByLabel("Oldin va keyin taqqoslash")).toBeVisible();
  await page.getByRole("button", { name: /Qaytarish: oxirgi AI/ }).click();
  await expect(page.getByText("Oldingi versiyaga qaytildi")).toBeVisible();

  // History shows every version (sketch, render, 4 variants, edit)
  await page.getByRole("tab", { name: "Tarix" }).click();
  await expect(page.getByRole("list", { name: "Versiyalar tarixi" }).getByRole("listitem")).toHaveCount(7);

  // 6. advisor: 3-part answer + tags (AC7)
  await page.getByRole("tab", { name: "AI maslahatchi" }).click();
  await page.getByRole("button", { name: "Tahlil qilish" }).click();
  const advice = page.getByTestId("advice");
  await expect(advice.getByText("Kuchli tomonlar")).toBeVisible();
  await expect(advice.getByText("Yaxshilash bo'yicha maslahatlar")).toBeVisible();
  await expect(advice.getByText("Qaysi bizneslarga mos")).toBeVisible();
  await page.getByRole("tab", { name: "Teglar" }).click();
  await expect(page.getByTestId("tags").getByText("minimalizm").first()).toBeVisible();
  await a11y(page);

  // 7. publish (AC8)
  await page.getByRole("button", { name: "Portfolioga nashr" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Nom")).not.toHaveValue("Nomsiz ish");
  const title = await dialog.getByLabel("Nom").inputValue();
  await dialog.getByRole("button", { name: "Nashr qilish" }).click();
  await expect(page.getByText("Ishingiz Katalogda!")).toBeVisible();
  await page.getByRole("link", { name: "Loyiha sahifasini ko'rish" }).click();
  await page.waitForURL(/\/w\//);
  const projectUrl = page.url();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(page.getByText("1. Eskiz")).toBeVisible();
  await expect(page.getByText("2. AI render")).toBeVisible();
  await a11y(page);

  // profile style summary updated
  await page.getByRole("link", { name: /Dilfuza Demo/ }).click();
  await expect(page.getByTestId("style-summary")).toContainText(/minimalizm 100%/i);

  // 8. Katalog search (AC10): new work in the top 3, here the first
  await page.goto("/katalog");
  await page.getByLabel("AI qidiruv").fill("Samarqand yoki Toshkentdagi minimal yozgi ko'ylak");
  await page.getByRole("button", { name: "Qidirish" }).click();
  await expect(page.getByTestId("katalog-grid").locator("a").first()).toContainText(title);
  await page.getByLabel("AI qidiruv").fill("yozgi minimalistik ko'ylak");
  await page.getByRole("button", { name: "Qidirish" }).click();
  const top3 = await page.getByTestId("katalog-grid").locator("a p:first-child").evaluateAll((els) => els.slice(0, 3).map((e) => e.textContent));
  expect(top3).toContain(title);
  await a11y(page);

  // share link opens without an account (F8)
  const anon = await browser.newContext();
  const ap = await anon.newPage();
  await ap.goto(projectUrl);
  await expect(ap.getByRole("heading", { level: 1 })).toHaveText(title);
  await anon.close();

  expect(errors).toEqual([]);
});

test("link-only work opens by link but is not in Katalog (F8)", async ({ page, browser }) => {
  const errors = guard(page);
  await signUp(page, "Link Only", "link-only");
  await newRender(page);
  await page.getByRole("button", { name: "Portfolioga nashr" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Nom")).not.toHaveValue("Nomsiz ish");
  await dialog.getByLabel("Nom").fill("Maxfiy havola ishi");
  await dialog.getByRole("tab", { name: "Faqat havola orqali" }).click();
  await dialog.getByRole("button", { name: "Nashr qilish" }).click();
  await expect(page.getByText("Ishingiz nashr qilindi")).toBeVisible();
  await page.getByRole("link", { name: "Loyiha sahifasini ko'rish" }).click();
  await page.waitForURL(/\/w\//);
  const url = page.url();

  const anon = await browser.newContext();
  const ap = await anon.newPage();
  await ap.goto(url);
  await expect(ap.getByRole("heading", { level: 1 })).toHaveText("Maxfiy havola ishi");
  await ap.goto("/katalog");
  await expect(ap.getByTestId("katalog-grid")).not.toContainText("Maxfiy havola ishi");
  await anon.close();
  expect(errors).toEqual([]);
});

test("AI errors show an Uzbek message and keep the app usable", async ({ page }) => {
  await signUp(page, "Xato Test", "xato-test");
  await page.getByRole("button", { name: "Yangi ish" }).first().click();
  await page.waitForURL(/\/studio\/[0-9a-f-]{36}/);
  // render without any sketch → friendly Uzbek message, no crash
  await page.getByRole("button", { name: "Render · 1 kredit" }).click();
  await expect(page.getByText("Avval eskiz yuklang yoki chizing.")).toBeVisible();
  // invalid upload type
  await page.getByTestId("sketch-input").setInputFiles({ name: "x.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
  await expect(page.getByText("Faqat PNG yoki JPG rasm yuklang.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Render · 1 kredit" })).toBeEnabled();
});
