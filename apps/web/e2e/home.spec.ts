import { expect, test } from "@playwright/test";
import { PROBLEM } from "./paths";

function collectErrors(page: import("@playwright/test").Page) {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(err.message));
  return errors;
}

test("home lists the problems from content/", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");
  await expect(page).toHaveTitle("ProDev_AI System Design Lab");
  const link = page.getByRole("link", { name: /Returns-policy support bot/ });
  await expect(link).toContainText("L2 Builder · Build · About 30 min");
  await link.click();
  await expect(page).toHaveURL(PROBLEM);
  expect(errors).toEqual([]);
});

test("problem page loads without console errors", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(PROBLEM);
  await expect(page).toHaveTitle("Returns-policy support bot · ProDev_AI System Design Lab");
  await expect(page.getByRole("banner")).toContainText("ProDev_AI System Design Lab");
  expect(errors).toEqual([]);
});

test("an unknown problem is a 404", async ({ page }) => {
  const res = await page.goto("/problems/no-such-problem");
  expect(res?.status()).toBe(404);
});
