import { mkdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { signIn } from "./helpers";

/**
 * "/" = landing for guests, home dashboard for members (docs/bosh-sahifa/TUZILMA.md).
 * Screenshots for the docs with BOSH_SCREENS=1.
 */
const DIR = "docs/bosh-sahifa";
async function shoot(page: Page, name: string) {
  if (!process.env.BOSH_SCREENS) return;
  mkdirSync(DIR, { recursive: true });
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${DIR}/${name}-1440.png`, fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${DIR}/${name}-390.png`, fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });
}

test("guest sees the landing, not the dashboard", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Qanday ishlaydi?" })).toBeVisible();
  await expect(page.getByTestId("home-designer")).toHaveCount(0);
});

test("designer home dashboard", async ({ page }) => {
  await signIn(page, "shahzoda-a@seed.modalink.local", "designer", "/studio");
  await page.goto("/");
  const home = page.getByTestId("home-designer");
  await expect(home).toBeVisible();
  await expect(page.getByText("Qanday ishlaydi?")).toHaveCount(0);
  for (const h of ["Davom ettiring", "Profil kuchi", "Siz uchun takliflar", "Arizalarim", "Portfolio · 7 kun", "Xabarlar"]) await expect(home.getByRole("heading", { name: h, exact: true })).toBeVisible();
  await expect(home.getByRole("link", { name: /AI bilan g'oya/ })).toHaveAttribute("href", "/studio/goya");
  await shoot(page, "dizayner");
});

test("business home dashboard", async ({ page }) => {
  await signIn(page, "atlas-moda@seed.modalink.local", "business", "/takliflar");
  await page.goto("/");
  const home = page.getByTestId("home-business");
  await expect(home).toBeVisible();
  for (const h of ["Faol takliflaringiz", "Siz uchun dizaynerlar", "Yangi javoblar", "Yarmarka va tanlovlar"]) await expect(home.getByRole("heading", { name: h, exact: true })).toBeVisible();
  await expect(home.getByRole("link", { name: /AI bilan taklif yozish/ })).toHaveAttribute("href", "/takliflar/yangi");
  await shoot(page, "biznes");
});
