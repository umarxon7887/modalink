import { expect, type Page, test } from "@playwright/test";
import { a11y, guard, signUp } from "./helpers";

/** Eskiz studio, stage 1 (docs/eskiz-studio/QURISH-TOPSHIRIQ.md §3): one editor, modes, and every entry point. */

const SKETCH = "public/demo/sketch.png";

async function designer(page: Page, name: string, handle: string) {
  await signUp(page, name, handle, "designer");
  await page.waitForURL(/\/studio$/);
}

async function drawStroke(page: Page) {
  const box = (await page.getByTestId("sketch-panel").boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.3);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(box.x + box.width * (0.35 + i * 0.015), box.y + box.height * (0.3 + i * 0.03));
  await page.mouse.up();
}

test("entry: Studio 'Chizishni boshlash' → NewProjectDialog → Eskiz; modes switch; work card reopens the last mode", async ({ page }) => {
  const errors = guard(page);
  await designer(page, "Eskiz Chizuvchi", "eskiz-chizuvchi");

  await page.getByRole("button", { name: "Chizishni boshlash" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Yangi loyiha" });
  await dialog.getByLabel("Loyiha nomi").fill("Bahorgi shim");
  await dialog.getByRole("radio", { name: "Shim" }).click();
  await dialog.getByRole("radio", { name: "Erkak" }).click();
  await dialog.getByRole("radio", { name: "Orqa tomondan" }).click();
  await dialog.getByRole("radio", { name: /^A4/ }).click();
  await a11y(page);
  await dialog.getByRole("button", { name: "Chizishni boshlash" }).click();

  await page.waitForURL(/\/studio\/[0-9a-f-]{36}\?mode=eskiz$/);
  await expect(page.getByTestId("studio-editor")).toHaveAttribute("data-mode", "eskiz");
  await expect(page.getByLabel("Ish nomi")).toHaveValue("Bahorgi shim");
  await expect(page.getByTestId("status-bar")).toContainText("A4 · 21×29.7 sm");
  await expect(page.getByTestId("status-bar")).toContainText("Shim");
  await expect(page.getByRole("list", { name: "Qatlamlar" }).getByRole("listitem")).toHaveCount(4);
  await page.locator("[data-testid=sketch-panel] canvas").first().waitFor();
  await drawStroke(page);
  await expect(page.getByRole("button", { name: "Bekor qilish (Ctrl+Z)" })).toBeEnabled();
  // the drawing autosaves as a sketch version
  await expect(page.getByTitle("Versiyalar soni")).toHaveText("v1");
  await expect(page.getByText("Saqlandi", { exact: true })).toBeVisible();

  // Zen: F hides the chrome, the floating button brings it back
  await page.getByTestId("canvas-area").focus();
  await page.keyboard.press("f");
  await expect(page.getByTestId("editor-topbar")).toBeHidden();
  await page.getByRole("button", { name: "Zen rejimidan chiqish" }).click();
  await expect(page.getByTestId("editor-topbar")).toBeVisible();

  // modes: AI ko'rinish keeps the drawing next to the render panel; Lekalo is an empty state for now
  await page.getByRole("button", { name: "AI ko'rinish" }).click();
  await expect(page).toHaveURL(/mode=ai/);
  await expect(page.getByRole("button", { name: "Render · 1 kredit" })).toBeVisible();
  await expect(page.getByTestId("sketch-panel")).toBeVisible();
  await page.getByRole("button", { name: "Lekalo", exact: true }).click();
  await expect(page).toHaveURL(/mode=lekalo/);
  await expect(page.getByRole("heading", { name: "Lekalo tez orada" })).toBeVisible();
  await a11y(page);

  // the work card opens the mode the work was left in
  await page.getByRole("link", { name: "Studioga qaytish" }).click();
  await page.waitForURL(/\/studio$/);
  await page.getByRole("link", { name: /Bahorgi shim/ }).first().click();
  await page.waitForURL(/\?mode=lekalo$/);
  await expect(page.getByTestId("studio-editor")).toHaveAttribute("data-mode", "lekalo");
  expect(errors).toEqual([]);
});

test("entry: the four Studio tool cards open the right mode and panel", async ({ page }) => {
  const errors = guard(page);
  await designer(page, "Vosita Sinov", "vosita-sinov");
  const cases: [string, RegExp, string][] = [
    ["Eskiz chizish", /\?mode=eskiz$/, "eskiz"],
    ["Lekalo", /\?mode=lekalo$/, "lekalo"],
    ["Mato sinash", /\?mode=eskiz&panel=mato$/, "eskiz"],
    ["AI render", /\?mode=ai$/, "ai"],
  ];
  for (const [card, url, mode] of cases) {
    await page.goto("/studio");
    await page.getByRole("button", { name: card, exact: true }).click();
    await page.waitForURL(url);
    await expect(page.getByTestId("studio-editor")).toHaveAttribute("data-mode", mode);
    if (card === "Mato sinash") await expect(page.getByTestId("mato-panel")).toBeVisible();
    if (card === "AI render") await expect(page.getByRole("tab", { name: "Variantlar" })).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("entry: AI g'oya → 'Qo'lda chizishda davom etish' opens Eskiz with the idea as a 30 % reference", async ({ page }) => {
  const errors = guard(page);
  await designer(page, "Goya Chizuvchi", "goya-chizuvchi");
  await page.goto("/studio/goya");
  await page.getByLabel("G'oyangiz").fill("adras matosidan bahorgi uzun ko'ylak, keng yenglar");
  await page.getByRole("button", { name: "G'oya yaratish · 3 render" }).click();
  await page.waitForURL(/\/studio\/goya\?work=/);
  await page.getByRole("button", { name: "Qo'lda chizishda davom etish" }).click();
  await page.waitForURL(/\/studio\/[0-9a-f-]{36}\?mode=eskiz$/);
  const id = page.url().match(/studio\/([0-9a-f-]{36})/)![1];
  const { work } = await (await page.request.get(`/api/works/${id}`)).json();
  expect(work.studio_doc.reference).toMatchObject({ opacity: 0.3 });
  expect(work.studio_doc.reference.image_url).toBeTruthy();
  expect(work.studio_doc.reference).not.toHaveProperty("image_path");
  await expect(page.getByTestId("studio-editor")).toHaveAttribute("data-mode", "eskiz");
  // a version the user does not own cannot be used as a reference
  const other = await page.request.post("/api/works", { data: { reference_version_id: "00000000-0000-4000-8000-000000000000" } });
  expect(other.status()).toBe(400);
  expect(errors).toEqual([]);
});

// Runs before community.spec.ts finalizes "Bahor kapsulasi"; publishes without entering so its entry counts stay.
test("entry: contest 'Loyiha topshirish' → new editor → render → publish dialog carries the contest", async ({ page }) => {
  const errors = guard(page);
  await designer(page, "Tanlov Ishtirokchi", "tanlov-ishtirokchi");
  await page.goto("/hamjamiyat/tanlovlar");
  await page.getByRole("link", { name: /Bahor kapsulasi/ }).click();
  await page.getByRole("link", { name: /Loyiha topshirish/ }).click();
  await page.waitForURL(/\/studio\?for_offer=/);
  await page.getByTestId("contest-banner").getByRole("button", { name: "Tanlov uchun ish yaratish" }).click();
  await page.waitForURL(/\/studio\/[0-9a-f-]{36}\?mode=eskiz&for_offer=/);
  await page.locator("[data-testid=sketch-panel] canvas").first().waitFor();
  await page.getByTestId("sketch-input").setInputFiles(SKETCH);
  await expect(page.getByText("Eskiz saqlandi")).toBeVisible();
  await page.getByRole("button", { name: "AI ko'rinish" }).click();
  await expect(page).toHaveURL(/mode=ai/);
  await expect(page).toHaveURL(/for_offer=/);
  await page.getByRole("button", { name: "Render · 1 kredit" }).click();
  await expect(page.getByTestId("render-image")).toBeVisible();
  await page.getByRole("button", { name: "Portfolioga nashr" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Nom")).not.toHaveValue("Nomsiz ish");
  const submit = dialog.getByRole("checkbox", { name: "Nashrdan keyin tanlovga topshirish" });
  await expect(submit).toBeChecked();
  await submit.uncheck();
  await dialog.getByRole("button", { name: "Nashr qilish" }).click();
  await expect(page.getByText("Ishingiz Katalogda!")).toBeVisible();
  expect(errors).toEqual([]);
});

test("entry: phone bottom nav '+' opens NewProjectDialog", async ({ page }) => {
  const errors = guard(page);
  await designer(page, "Telefon Foydalanuvchi", "telefon-foydalanuvchi");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/katalog");
  await page.getByRole("navigation", { name: "Pastki navigatsiya" }).getByRole("button", { name: "Yangi loyiha" }).click();
  await expect(page.getByRole("dialog", { name: "Yangi loyiha" })).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Chizishni boshlash" }).click();
  await page.waitForURL(/\/studio\/[0-9a-f-]{36}\?mode=eskiz$/);
  // phones get the read-only view of the new work
  await expect(page.getByText("Telefonda faqat ko'rish mumkin")).toBeVisible();
  expect(errors).toEqual([]);
});

test("tablet: 1024×1366 and 1366×1024 — drawer panels, 44 px targets, touch-action none, Zen button", async ({ page }) => {
  const errors = guard(page);
  await designer(page, "Planshet Dizayner", "planshet-dizayner");
  await page.setViewportSize({ width: 1024, height: 1366 });
  await page.getByRole("button", { name: "Eskiz chizish", exact: true }).click();
  await page.waitForURL(/\?mode=eskiz$/);
  await page.locator("[data-testid=sketch-panel] canvas").first().waitFor();

  // mode switcher stays, secondary actions move into "…", panels are a closed drawer
  await expect(page.getByTestId("mode-switcher")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ulashish" })).toHaveCount(0);
  await expect(page.getByTestId("side-panels")).not.toBeInViewport();
  await page.getByRole("button", { name: "Panellar" }).click();
  await expect(page.getByTestId("side-panels")).toBeInViewport();
  await expect(page.getByRole("list", { name: "Qatlamlar" })).toBeVisible();
  await page.getByRole("button", { name: "Panelni yopish" }).click();
  await expect(page.getByTestId("side-panels")).not.toBeInViewport();
  await page.getByRole("button", { name: "Boshqa amallar" }).click();
  await expect(page.getByRole("menuitem", { name: /Ulashish/ })).toBeVisible();
  await page.keyboard.press("Escape");

  // touch targets ≥ 44 px in the tool column, edge sliders present, canvas owns gestures
  // (the hidden sketch file input also has the button role; only the visible tool buttons are checked)
  for (const b of await page.getByTestId("tool-column").locator("button").all()) {
    const box = (await b.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  }
  await expect(page.getByRole("slider", { name: "Qalam o'lchami" })).toBeVisible();
  await expect(page.getByRole("slider", { name: "Shaffoflik" })).toBeVisible();
  expect(await page.getByTestId("canvas-area").evaluate((el) => getComputedStyle(el).touchAction)).toBe("none");

  // tools can move to the right (non-dominant hand setting)
  await page.getByRole("button", { name: "Boshqa amallar" }).click();
  await page.getByRole("menuitemcheckbox", { name: /Asboblar o'ng tomonda/ }).click();
  await page.keyboard.press("Escape");
  const tools = (await page.getByTestId("tool-column").boundingBox())!;
  expect(tools.x).toBeGreaterThan(900);

  // Zen via the floating button (no keyboard on a tablet)
  await page.getByRole("button", { name: "Zen rejimi", exact: true }).click();
  await expect(page.getByTestId("tool-column")).toBeHidden();
  await page.getByRole("button", { name: "Zen rejimidan chiqish" }).click();
  await expect(page.getByTestId("tool-column")).toBeVisible();

  // landscape: the panels float again (≥ 1180 px)
  await page.setViewportSize({ width: 1366, height: 1024 });
  await expect(page.getByTestId("side-panels")).toBeInViewport();
  await expect(page.getByRole("button", { name: "Ulashish" })).toBeVisible();
  await a11y(page);
  expect(errors).toEqual([]);
});

test("goya: attach an own work from 'Mening ishlarim' → AI variants → 'Ishga saqlash' adds a version to that work", async ({ page }) => {
  const errors = guard(page);
  await designer(page, "Biriktiruvchi Dizayner", "biriktiruvchi");
  // a work with a picture …
  await page.getByRole("button", { name: "AI render", exact: true }).click();
  await page.waitForURL(/\?mode=ai$/);
  const workId = page.url().match(/studio\/([0-9a-f-]{36})/)![1];
  await page.locator("[data-testid=sketch-panel] canvas").first().waitFor();
  await page.getByTestId("sketch-input").setInputFiles(SKETCH);
  await expect(page.getByText("Eskiz saqlandi")).toBeVisible();
  await page.getByLabel("Ish nomi").fill("Mening ko'ylagim");
  await expect.poll(async () => (await (await page.request.get(`/api/works/${workId}`)).json()).work.title).toBe("Mening ko'ylagim");
  // … and one without
  await page.request.post("/api/works", { data: { title: "Bo'sh ish" } });

  await page.goto("/studio/goya");
  await page.getByRole("button", { name: "Mening ishlarim" }).click();
  await expect(page.getByRole("button", { name: /Bo'sh ish — rasm yo'q/ })).toBeDisabled();
  await page.getByRole("button", { name: "Mening ko'ylagim — biriktirish" }).click();
  const chips = page.getByRole("list", { name: "Biriktirilgan ishlar" });
  await expect(chips).toContainText("Mening ko'ylagim");
  await expect(page.getByLabel("G'oyangiz")).toHaveAttribute("placeholder", /^Bu ishga qanday o'zgartirish/);
  await expect(page.getByText("Natija ishingizga yangi versiya sifatida saqlanadi")).toBeVisible();
  await a11y(page);
  await page.getByLabel("G'oyangiz").fill("yenglarini uzun qil, adras matodan qil");
  await page.getByRole("button", { name: "G'oya yaratish · 3 render" }).click();

  await page.waitForURL(/\/studio\/goya\?work=/);
  await expect(page.getByTestId("bubble-attachments")).toContainText("Mening ko'ylagim");
  const before = (await (await page.request.get(`/api/works/${workId}`)).json()).work.versions.length;
  await page.getByRole("button", { name: "“Mening ko'ylagim” ishiga saqlash" }).click();
  await expect(page.getByText("“Mening ko'ylagim” ishiga yangi versiya sifatida saqlandi")).toBeVisible();
  const after = (await (await page.request.get(`/api/works/${workId}`)).json()).work;
  expect(after.versions.length).toBe(before + 1);
  const current = after.versions.find((v: { id: string }) => v.id === after.current_version_id);
  expect(current.kind).toBe("edit");
  expect(current.params.adopted_from).toBeTruthy();
  // the work's history in the studio shows it
  await page.goto(`/studio/${workId}?mode=ai`);
  await page.getByRole("tab", { name: "Tarix" }).click();
  await expect(page.getByRole("list", { name: "Versiyalar tarixi" }).getByRole("listitem")).toHaveCount(before + 1);
  expect(errors).toEqual([]);
});
