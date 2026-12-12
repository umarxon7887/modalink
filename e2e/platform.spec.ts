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
  expect(errors).toEqual([]);
});
