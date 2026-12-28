import { expect, test } from "@playwright/test";
import { coach, openProblem } from "./canvas";

test.use({ reducedMotion: "reduce" });

test("the guided run builds the design, stress-tests it and ends with a score of 90", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await openProblem(page);
  await page.getByRole("button", { name: "Watch a guided run" }).click();
  await expect(page.getByRole("button", { name: "Stop the guided run" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add Vector DB" })).toBeDisabled();
  await expect(coach(page)).toHaveText("Fix: a load balancer with autoscaling", {
    timeout: 150_000,
  });
  await expect(page.locator("[data-score]")).toHaveText("90", { timeout: 60_000 });
  await expect(
    page.getByRole("heading", { name: "Passed: a sound, affordable design" }),
  ).toBeVisible();
  await expect(page.locator("[data-stress='spike'] em")).toHaveText("✓ Survived");
});

test("the guided run can be stopped", async ({ page }) => {
  await openProblem(page);
  await page.getByRole("button", { name: "Watch a guided run" }).click();
  await expect(coach(page)).toHaveText("The starting design");
  await page.getByRole("button", { name: "Stop the guided run" }).click();
  await expect(coach(page)).toHaveText("Guided run stopped", { timeout: 20_000 });
  await expect(page.getByRole("button", { name: "Watch a guided run" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Add Vector DB" })).toBeEnabled();
  await expect(page.locator("#guided-cursor")).toBeHidden();
});
