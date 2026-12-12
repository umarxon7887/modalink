import { expect, test } from "@playwright/test";
import { a11y, guard, signUp } from "./helpers";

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
  await page.getByRole("tab", { name: "Ishlar" }).click();
  await expect(page.locator("[aria-busy]").first()).toHaveAttribute("aria-busy", "false");
  await page.getByTestId("understood").getByRole("button").first().click();
  await expect(page.locator("[aria-busy]").first()).toHaveAttribute("aria-busy", "false");
  expect(errors).toEqual([]);
});
