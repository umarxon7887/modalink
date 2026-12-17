import { mkdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { signUp } from "./helpers";

/**
 * Screenshots for docs/eskiz-studio/HISOBOT.md — only when ESKIZ_SCREENS=1:
 *   ESKIZ_SCREENS=1 npx playwright test e2e/99-eskiz-screens.spec.ts --trace off
 */
test.skip(!process.env.ESKIZ_SCREENS, "screenshots only on request");

const DIR = "docs/eskiz-studio/screens";
const SKETCH = "public/demo/sketch.png";

async function shoot(page: Page, name: string) {
  await page.waitForTimeout(700); // animations settle
  await page.screenshot({ path: `${DIR}/${name}.png` });
}

test("eskiz studio screens", async ({ page }) => {
  mkdirSync(DIR, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 1024 });
  await signUp(page, "Malika Eskiz", "malika-eskiz", "designer");
  await page.waitForURL(/\/studio$/);
  await expect(page.getByRole("heading", { name: /Xush kelibsiz/ })).toBeVisible();
  await shoot(page, "studio-home-1440");
  await page.getByRole("button", { name: "Chizishni boshlash" }).first().click();
  await shoot(page, "yangi-loyiha-1440");
  await page.getByRole("dialog").getByLabel("Loyiha nomi").fill("Bahorgi adras ko'ylak");
  await page.getByRole("dialog").getByRole("button", { name: "Chizishni boshlash" }).click();
  await page.waitForURL(/\?mode=eskiz$/);
  await page.locator("[data-testid=sketch-panel] canvas").first().waitFor();
  await page.getByTestId("sketch-input").setInputFiles(SKETCH);
  await expect(page.getByText("Eskiz saqlandi")).toBeVisible();
  await expect(page.getByText("Eskiz saqlandi")).toBeHidden({ timeout: 15_000 });
  await shoot(page, "eskiz-1440");
  await page.getByRole("tab", { name: "Mato" }).click();
  await shoot(page, "eskiz-mato-1440");
  await page.getByRole("button", { name: "AI ko'rinish" }).click();
  await page.getByLabel("Qisqa tavsif").fill("adras matosidan bahorgi ko'ylak");
  await page.getByRole("button", { name: "Render · 1 kredit" }).click();
  await expect(page.getByTestId("render-image")).toBeVisible();
  await expect(page.getByText("Render tayyor")).toBeHidden({ timeout: 15_000 });
  await shoot(page, "ai-korinish-1440");
  await page.getByRole("button", { name: "Lekalo", exact: true }).click();
  await shoot(page, "lekalo-1440");

  for (const [w, h, tag] of [[1024, 1366, "planshet-tik"], [1366, 1024, "planshet-yotiq"]] as const) {
    await page.setViewportSize({ width: w, height: h });
    for (const [mode, label] of [["eskiz", "Eskiz"], ["lekalo", "Lekalo"], ["ai", "AI ko'rinish"]] as const) {
      await page.getByRole("button", { name: label, exact: true }).click();
      await shoot(page, `${tag}-${mode}`);
    }
  }
  await page.setViewportSize({ width: 1024, height: 1366 });
  await page.getByRole("button", { name: "Eskiz", exact: true }).click();
  await page.getByRole("button", { name: "Panellar" }).click();
  await shoot(page, "planshet-tik-panel-drawer");
});
