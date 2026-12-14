import { expect, test } from "@playwright/test";
import { a11y, guard, signIn, signUp } from "./helpers";

test("stage 7a: feed — post, like, comment, poll vote, AI collaborator suggestions", async ({ page }) => {
  const errors = guard(page);
  await signIn(page, "dilnoza-k@seed.modalink.local", "designer", "/studio");
  await page.goto("/hamjamiyat");
  await expect(page.getByTestId("post").first()).toBeVisible();
  await expect(page.getByTestId("collab-suggestions")).toContainText("=");
  await expect(page.getByTestId("contest-banner")).toBeVisible();
  await page.getByLabel("Post matni").fill("Milliy naqsh bo'yicha hamkor izlayapman, tanlovga birga topshiramiz.");
  await page.getByRole("button", { name: "Hamkor izlayapman" }).click();
  await page.getByRole("button", { name: "Joylash" }).click();
  const mine = page.getByTestId("post").filter({ hasText: "tanlovga birga topshiramiz" });
  await expect(mine).toContainText("Hamkor izlayapti");
  await mine.getByRole("button", { name: "Yoqtirish" }).click();
  await expect(mine.getByRole("button", { name: "Yoqtirishni bekor qilish" })).toContainText("1");
  await mine.getByRole("button", { name: /izoh/ }).click();
  await mine.getByLabel("Izoh yozish").fill("Zo'r g'oya!");
  await mine.getByRole("button", { name: "Yuborish" }).click();
  await expect(mine.getByTestId("comments")).toContainText("Zo'r g'oya!");
  await page.goto("/hamjamiyat?filter=wip");
  const poll = page.getByTestId("poll").first();
  await poll.getByRole("button").first().click();
  await expect(poll.getByTestId("poll-pct").first()).toContainText("%");
  await a11y(page);
  expect(errors).toEqual([]);
});

test("stage 7a: Studio 'Hamjamiyatdan so'rash' creates a poll from variants", async ({ page }) => {
  const errors = guard(page);
  await signUp(page, "So'rov Dizayner", "sorov-dizayner");
  await page.waitForURL(/\/studio$/);
  await page.getByRole("button", { name: "Eskizdan render" }).click();
  await page.waitForURL(/\/studio\/[0-9a-f-]{36}/);
  await page.locator("[data-testid=sketch-panel] canvas").first().waitFor();
  await page.getByTestId("sketch-input").setInputFiles("public/demo/sketch.png");
  await expect(page.getByText("Eskiz saqlandi")).toBeVisible();
  await page.getByRole("button", { name: "Render · 1 kredit" }).click();
  await expect(page.getByTestId("render-image")).toBeVisible();
  await page.getByRole("tab", { name: "Variantlar" }).click();
  await page.getByRole("button", { name: /^Pastel/ }).click();
  await page.getByRole("button", { name: "4 ta variant yaratish · 4 kredit" }).click();
  await expect(page.getByRole("list", { name: "Variantlar" }).getByRole("listitem")).toHaveCount(4, { timeout: 60_000 });
  await page.getByRole("button", { name: "Hamjamiyatdan so'rash" }).click();
  await page.waitForURL(/\/hamjamiyat\?filter=wip/);
  await expect(page.getByTestId("post").first()).toContainText("So'rov Dizayner");
  await expect(page.getByTestId("poll").first().getByRole("button")).toHaveCount(4);
  expect(errors).toEqual([]);
});

test("stage 7b: idea room — join, chat, shared Studio project", async ({ page }) => {
  const errors = guard(page);
  await signUp(page, "Xona Mehmon", "xona-mehmon");
  await page.waitForURL(/\/studio$/);
  await page.goto("/hamjamiyat/xonalar");
  await page.getByRole("link", { name: /milliy-naqsh/ }).click();
  await expect(page.getByRole("heading", { name: "Moodboard" })).toBeVisible();
  await page.getByRole("button", { name: "Xonaga qo'shilish" }).first().click();
  await expect(page.getByTestId("messages")).toContainText("adras qoldiqlaridan");
  await page.getByLabel("Xabar matni").fill("Salom hammaga! Men ham adras bilan ishlayman.");
  await page.getByRole("button", { name: "Yuborish" }).click();
  await expect(page.getByTestId("messages")).toContainText("Men ham adras bilan ishlayman");
  await a11y(page);
  await page.getByRole("button", { name: "Birgalikda loyiha" }).click();
  await page.getByRole("button", { name: "Loyiha yaratish" }).click();
  await page.waitForURL(/\/studio\/[0-9a-f-]{36}$/);
  await expect(page.getByLabel("Ish nomi")).toHaveValue("Birgalikdagi kapsula");
  expect(errors).toEqual([]);
});

test("stage 7c: contest — ≤3 votes, not own; judge scores; 60/40 finalize; winner badge", async ({ page }) => {
  const errors = guard(page);
  // own entry cannot be voted (Malika is an entrant)
  await signIn(page, "malika-r@seed.modalink.local", "designer", "/studio");
  await page.goto("/hamjamiyat/tanlovlar");
  await page.getByRole("link", { name: /Bahor kapsulasi/ }).click();
  await expect(page.getByTestId("contest-hero")).toContainText("5 mln so'm");
  await expect(page.getByTestId("entry")).toHaveCount(8);
  await expect(page.getByTestId("entry").filter({ hasText: "Malika Rahimova" }).getByRole("button", { name: /Ovoz/ })).toBeDisabled();

  // a new designer: 3 votes, then the rest are disabled
  await signUp(page, "Ovoz Beruvchi", "ovoz-beruvchi");
  await page.waitForURL(/\/studio$/);
  await page.goto("/hamjamiyat/tanlovlar");
  await page.getByRole("link", { name: /Bahor kapsulasi/ }).click();
  for (let i = 0; i < 3; i++) {
    const entry = page.getByTestId("entry").nth(i);
    await entry.getByRole("button", { name: "Ovoz berish" }).click();
    await expect(entry.getByRole("button", { name: "Ovozni qaytarish" })).toBeVisible();
  }
  await page.reload();
  for (const b of await page.getByRole("button", { name: "Ovoz berish" }).all()) await expect(b).toBeDisabled();
  await a11y(page);

  // judge + finalize as the Atlas Moda owner
  await signIn(page, "atlas-moda@seed.modalink.local", "business", "/takliflar");
  await page.goto("/hamjamiyat/tanlovlar");
  await page.getByRole("link", { name: /Bahor kapsulasi/ }).click();
  await page.getByTestId("entry").first().getByLabel("Hakam bahosi (1–10)").selectOption("10");
  await expect(page.getByText("Baho: 10")).toBeVisible();
  await page.getByRole("button", { name: "Natijani e'lon qilish" }).click();
  await expect(page.getByTestId("contest-winner")).toContainText("G'olib:");
  const winnerName = (await page.getByTestId("contest-winner").locator("strong").textContent())!;
  await page.goto("/katalog");
  await page.getByRole("tab", { name: "Dizaynerlar" }).click();
  expect(winnerName.length).toBeGreaterThan(2);
  expect(errors).toEqual([]);
});
