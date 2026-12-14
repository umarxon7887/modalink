import path from "node:path";
import { expect, test } from "@playwright/test";
import { a11y, guard, signIn, signUp } from "./helpers";

const img = (name: string) => path.join(process.cwd(), "public", "demo", name);

test("extras: onboarding '3 ta ishingizni yuklang' fills the style summary", async ({ page }) => {
  const errors = guard(page);
  await page.context().clearCookies();
  await page.goto("/kirish");
  await page.getByRole("link", { name: /Men dizaynerman/ }).click();
  await page.getByLabel("Email").fill("uch-ish@e2e.test");
  await page.getByRole("button", { name: "Kirish", exact: true }).last().click();
  await page.waitForURL(/profil\/yangi/);
  await page.getByLabel("Ism va familiya").fill("Uch Ish");
  await page.getByLabel(/handle/).fill("uch-ish");
  await page.getByRole("button", { name: "Profilni saqlash" }).click();
  await page.waitForURL(/profil\/ishlar/);
  await expect(page.getByRole("heading", { name: "3 ta ishingizni yuklang" })).toBeVisible();
  await a11y(page);
  await page.getByLabel("1-ish rasmi").setInputFiles(img("render.png"));
  await page.getByLabel("2-ish rasmi").setInputFiles(img("sketch.png"));
  await page.getByRole("button", { name: "Yuklash va uslubni aniqlash" }).click();
  const done = page.getByTestId("first-works-done");
  await expect(done).toContainText("2 ta ish profilingizga qo'shildi");
  await expect(done.getByRole("listitem").first()).toContainText("%");
  await done.getByRole("link", { name: "Profilni ko'rish" }).click();
  await page.waitForURL(/\/d\/uch-ish/);
  await expect(page.locator('a[href^="/w/"]').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("extras: AI Mixer in an idea room — blend, another variant, open in Studio", async ({ page }) => {
  const errors = guard(page);
  await signUp(page, "Mixer Sinov", "mixer-sinov");
  await page.waitForURL(/\/studio$/);
  await page.goto("/hamjamiyat/xonalar/eko-moda");
  await page.getByRole("button", { name: "Xonaga qo'shilish" }).first().click();
  const boxes = page.getByRole("checkbox", { name: /^Mixer:/ });
  // the checkbox is visually hidden; the picture (its label) is what people click
  await boxes.nth(0).locator("xpath=..").click();
  await boxes.nth(1).locator("xpath=..").click();
  await expect(boxes.nth(1)).toBeChecked();
  await page.getByRole("button", { name: "Aralashtirish" }).click();
  const results = page.getByTestId("mix-result");
  await expect(results).toHaveCount(1);
  await expect(results.first().getByRole("img")).toBeVisible();
  await a11y(page);
  await results.first().getByRole("button", { name: "Yana variant" }).click();
  await expect(results).toHaveCount(2);
  await expect(results.nth(1)).toContainText("rollar almashtirilgan");
  await results.nth(1).getByRole("button", { name: "Studio'da ochish" }).click();
  await page.waitForURL(/\/studio\/[0-9a-f-]{36}$/);
  await expect(page.getByLabel("Ish nomi")).toHaveValue(/^Mix: /);
  expect(errors).toEqual([]);
});

test("extras: AI price advice for a service", async ({ page }) => {
  const errors = guard(page);
  await signIn(page, "dilnoza-k@seed.modalink.local", "designer", "/d/dilnoza-k");
  await page.getByRole("button", { name: "Profilni tahrirlash" }).click();
  await page.getByRole("button", { name: "Xizmat qo'shish" }).click();
  const title = page.getByLabel("Nomi").last();
  await title.fill("Tech pack tayyorlash");
  await page.getByRole("button", { name: "AI narx taklif qiladi" }).last().click();
  await expect(page.getByTestId("price-why").last()).toContainText("so'm");
  await expect(page.getByLabel("Narx dan").last()).not.toHaveValue("");
  await expect(page.getByLabel("Kun").last()).not.toHaveValue("");
  expect(errors).toEqual([]);
});

test("extras: Katalog colour filter, view counting, server PDF portfolio", async ({ page, request }) => {
  const errors = guard(page);
  await page.goto("/katalog");
  await page.getByRole("button", { name: "Rang" }).click();
  const rang = page.getByRole("group", { name: "Rang" });
  await expect(rang.getByRole("button", { name: "Ko'k" })).toBeVisible();
  const search = page.waitForResponse((r) => r.url().includes("/api/search") && r.request().method() === "POST");
  await rang.getByRole("button", { name: "Ko'k" }).click();
  const body = await (await search).json();
  expect(JSON.parse((await search).request().postData() ?? "{}").filters.color).toBe("blue");
  expect(Array.isArray(body.works)).toBe(true);

  const view = page.waitForResponse((r) => /\/api\/works\/[0-9a-f-]{36}\/view$/.test(r.url()));
  await page.goto("/katalog");
  await page.locator('a[href^="/w/"]').first().click();
  expect((await view).status()).toBe(204);

  const pdf = await request.get("/api/portfolio/malika-r");
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-type"]).toContain("application/pdf");
  expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF");
  expect((await request.get("/api/portfolio/yoq-odam")).status()).toBe(404);
  expect(errors).toEqual([]);
});

test("extras: business uploads a logo when creating the organization page", async ({ page }) => {
  const errors = guard(page);
  await signUp(page, "Logo Vakil", "logo-vakil", "business", "/kirish");
  await page.waitForURL(/tashkilot\/yangi/);
  await page.getByLabel("Tashkilot nomi").fill("Logo Moda");
  await page.getByLabel("Logotip (ixtiyoriy)").setInputFiles(img("render.png"));
  await expect(page.getByAltText("Logotip ko'rinishi")).toBeVisible();
  await page.getByRole("button", { name: "Sahifani yaratish" }).click();
  await page.waitForURL(/\/t\/logo-moda/);
  const logo = page.getByRole("img", { name: "Logo Moda" }).first();
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(256);
  expect(errors).toEqual([]);
});
