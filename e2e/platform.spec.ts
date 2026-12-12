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
  await a11y(page);
  await page.getByRole("button", { name: "Taklifni e'lon qilish — bepul" }).click();
  await page.waitForURL(/\/takliflar\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/milliy naqshli ko'ylak/i);
  await page.goto("/t/atlas-test-moda");
  await expect(page.getByRole("link", { name: /milliy naqshli ko'ylak/i })).toBeVisible();
  expect(errors).toEqual([]);
});
