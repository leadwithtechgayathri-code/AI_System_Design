import { expect, test } from "@playwright/test";
import { PROBLEM } from "./paths";

test("brief renders the problem file", async ({ page }) => {
  await page.goto(PROBLEM);
  const brief = page.getByRole("complementary", { name: "Returns-policy support bot" });
  await expect(brief.getByRole("heading", { level: 1 })).toHaveText("Returns-policy support bot");
  await expect(
    brief.getByRole("list", { name: "About this problem" }).getByRole("listitem"),
  ).toHaveText(["L2 Builder", "Build", "About 30 min"]);
  await expect(brief).toContainText("ShopKart, a fashion brand selling online");
  await expect(brief).toContainText("Every answer must come from the official policy documents");
  await expect(brief).toContainText("Finance has fixed the budget; it will not grow");
  await expect(brief).toContainText("Meet all four targets in the results panel");
  await expect(brief).toContainText("A score of 70 passes.");
  await expect(brief).toContainText("simulated approximations");
});

test("'How an engineer thinks' opens by keyboard", async ({ page }) => {
  await page.goto(PROBLEM);
  const question = page.getByText("Does every question need the biggest model?");
  await expect(question).toBeHidden();
  await page.getByText("How an engineer thinks").focus();
  await page.keyboard.press("Enter");
  await expect(question).toBeVisible();
});
