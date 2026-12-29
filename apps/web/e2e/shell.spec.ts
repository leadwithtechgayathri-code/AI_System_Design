import { expect, test } from "@playwright/test";
import { PROBLEM } from "./paths";

test("progress marks the current step", async ({ page }) => {
  await page.goto(PROBLEM);
  const steps = page.getByRole("list", { name: "Progress" }).getByRole("listitem");
  await expect(steps).toHaveText(["1Brief", "2Design", "3Simulate", "4Review"]);
  await expect(steps.first()).toHaveAttribute("aria-current", "step");
  await expect(page.locator('[aria-current="step"]')).toHaveCount(1);
});

test("theme toggle switches, persists and returns to system", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto(PROBLEM);
  const html = page.locator("html");
  const group = page.getByRole("group", { name: "Colour theme" });
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

  await expect(group.getByRole("button", { name: "System" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(await bg()).toBe("rgb(246, 246, 243)");

  await group.getByRole("button", { name: "Dark" }).click();
  await expect(html).toHaveAttribute("data-theme", "dark");
  expect(await bg()).toBe("rgb(19, 20, 29)");

  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(group.getByRole("button", { name: "Dark" })).toHaveAttribute("aria-pressed", "true");

  await group.getByRole("button", { name: "System" }).click();
  await expect(html).not.toHaveAttribute("data-theme");
  expect(await bg()).toBe("rgb(246, 246, 243)");
});

test("keyboard: skip link first, then header controls in order", async ({ page }) => {
  await page.goto(PROBLEM);
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to the design canvas" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator("#stage")).toBeFocused();

  // Back from the canvas lands on the toolbar above it (its last button).
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("button", { name: "Watch a guided run" })).toBeFocused();

  await page.goto(PROBLEM);
  for (const name of ["System", "Light", "Dark"]) {
    await page.keyboard.press("Tab");
    // Skip link and home link come first.
    if (name === "System") for (let i = 0; i < 2; i++) await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name })).toBeFocused();
  }
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("theme buttons meet the 44px target size", async ({ page }) => {
  await page.goto(PROBLEM);
  for (const name of ["System", "Light", "Dark"]) {
    const box = await page.getByRole("button", { name }).boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
  }
});
