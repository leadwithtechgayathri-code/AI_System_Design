import { expect, test } from "@playwright/test";
import { PROBLEM } from "./paths";

test("no console errors across load, client navigation, theme change and reload", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning")
      errors.push(`${msg.type()}: ${msg.text()}`);
  });
  page.on("pageerror", (err) => errors.push(err.message));

  await page.goto("/");
  await page.getByRole("link", { name: /Returns-policy support bot/ }).click();
  await expect(page).toHaveURL(PROBLEM);
  await page.getByRole("button", { name: "Dark" }).click();
  await page.goBack();
  await page.goForward();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(errors).toEqual([]);
});
