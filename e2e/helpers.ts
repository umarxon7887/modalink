import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export function guard(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("response", (r) => r.status() >= 500 && errors.push(`${r.status()} ${r.url()}`));
  return errors;
}

export async function a11y(page: Page) {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations === 1)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
  const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const serious = res.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(
    serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ") + " " + (n.failureSummary ?? "").split("\n").slice(1, 2).join("")).join(" | ")}`),
  ).toEqual([]);
}

/** Role card → email → profile form (spec §4.1). Designers land on `next` (default /studio). */
export async function signUp(page: Page, name: string, handle: string, role: "designer" | "business" = "designer", start = "/studio") {
  await page.context().clearCookies();
  await page.goto(start);
  await expect(page).toHaveURL(/\/kirish/);
  await page.getByRole("link", { name: role === "designer" ? /Men dizaynerman/ : /Men biznesman/ }).click();
  await page.getByLabel("Email").fill(`${handle}@e2e.test`);
  await page.getByRole("button", { name: "Kirish", exact: true }).last().click();
  await page.waitForURL(/profil\/yangi/);
  await page.getByLabel(role === "designer" ? "Ism va familiya" : "Ismingiz (tashkilot vakili)").fill(name);
  await page.getByLabel(/handle/).fill(handle);
  await page.getByRole("button", { name: "Profilni saqlash" }).click();
  if (role === "designer") {
    // Onboarding step 3 "3 ta ishingizni yuklang" is optional (spec §4.1).
    await page.waitForURL(/profil\/ishlar/);
    await page.getByRole("link", { name: "Hozircha o'tkazib yuborish" }).click();
  } else {
    // wait for the profile to be saved before the test fires API calls that need it
    await page.waitForURL((u) => !u.pathname.startsWith("/profil/yangi"));
  }
}

/** Sign in as an existing account (seed designers: `${handle}@seed.modalink.local`). */
export async function signIn(page: Page, email: string, role: "designer" | "business", next: string) {
  await page.context().clearCookies();
  await page.goto(`/kirish?rol=${role === "business" ? "biznes" : "dizayner"}&next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Kirish", exact: true }).last().click();
  await page.waitForURL((u) => u.pathname === next.split("?")[0]);
}
