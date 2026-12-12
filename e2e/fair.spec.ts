import { expect, test } from "@playwright/test";
import { a11y, guard, signIn } from "./helpers";

test("stage 8: fair — 3 business recommendations with reasons; booking rules enforced on the server", async ({ page }) => {
  const errors = guard(page);
  await signIn(page, "nilufar-x@seed.modalink.local", "designer", "/studio");
  await page.goto("/yarmarka");
  await page.waitForURL(/\/yarmarka\/yosh-dizaynerlar-2027$/);
  await expect(page.getByTestId("fair-businesses").locator(":scope > li")).toHaveCount(5);
  const recs = page.getByTestId("fair-recs");
  await expect(recs.locator("ul > li")).toHaveCount(3);
  await expect(recs).toContainText("portfoliongizga");
  await a11y(page);
  await recs.getByRole("button", { name: "Uchrashuvlarni band qilish" }).click();
  await expect(page.getByTestId("my-meetings").getByRole("listitem")).toHaveCount(3);
  const times = await page.getByTestId("my-meetings").locator("strong").allTextContents();
  expect(new Set(times).size).toBe(3); // never two meetings at the same time

  // server rules via the API: same business twice, and same time twice
  const ev = await (await page.request.get("/api/events/yosh-dizaynerlar-2027")).json();
  expect(ev.businesses.length).toBe(5);
  const recApi = await (await page.request.get("/api/events/yosh-dizaynerlar-2027/recommendations")).json();
  const sameOrg = recApi.recommendations.find((r: { free_slots: unknown[] }) => r.free_slots.length > 0);
  const res = await page.request.post(`/api/event-slots/${sameOrg.free_slots[0].id}/book`);
  expect(res.status()).toBe(409);
  expect((await res.json()).error.message_uz).toMatch(/allaqachon|boshqa uchrashuv/);
  expect(errors).toEqual([]);
});
