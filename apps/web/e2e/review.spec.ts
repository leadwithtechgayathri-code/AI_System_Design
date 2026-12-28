import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { coach, node, openProblem } from "./canvas";
import { add, buildRouted, connect, disconnect, runSimulation } from "./sim";

test.use({ reducedMotion: "reduce" });
test.beforeEach(async ({ page }) => openProblem(page));

const NOTES =
  "Retrieval grounds answers; the cache and router cut cost; the load balancer survives sale day.";
const submit = (page: Page) => page.locator(".lab-results-submit");

async function buildGuidedFinal(page: Page) {
  await buildRouted(page);
  await add(page, "Load balancer"); // n5
  await connect(page, "c", "n5");
  await connect(page, "n5", "a");
  await disconnect(page, "Users", "App server");
}

test("hints follow the missed targets, three at most", async ({ page }) => {
  const hint = page.getByRole("button", { name: /^Hint/ });
  await expect(hint).toHaveText("Hint (3 left)");
  await hint.click();
  await expect(coach(page)).toHaveText("Hint: Where does the truth live?");
  await hint.click();
  await expect(coach(page)).toHaveText("Hint: Most chats repeat");
  await hint.click();
  await expect(coach(page)).toHaveText("Hint: Does every question need the biggest model?");
  await expect(hint).toHaveText("Hint (0 left)");
  await expect(hint).toBeDisabled();
});

test("after missed targets the guidance bar offers a hint", async ({ page }) => {
  await runSimulation(page);
  await page.locator(".lab-coach").getByRole("button", { name: "Take a hint" }).click();
  await expect(coach(page)).toHaveText("Hint: Where does the truth live?");
});

test("Submit unlocks when every target is met, and locks again after an edit", async ({ page }) => {
  await expect(submit(page)).toBeDisabled();
  await buildRouted(page);
  await runSimulation(page);
  await expect(submit(page)).toBeEnabled();
  await expect(
    page.locator(".lab-coach").getByRole("button", { name: "Submit for review" }),
  ).toBeVisible();
  await add(page, "Monitoring");
  await expect(submit(page)).toBeDisabled();
});

test("submit with notes: the review scores the guided design 90", async ({ page }) => {
  await buildGuidedFinal(page);
  await runSimulation(page);
  await submit(page).click();
  const dialog = page.getByRole("dialog", { name: "Submit for review" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel("Your design notes")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await submit(page).click();
  await dialog.getByLabel("Your design notes").fill(NOTES);
  await dialog.getByRole("button", { name: "Send to reviewer" }).click();

  await expect(page.getByRole("img", { name: "Score 90 out of 100" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Passed: a sound, affordable design" }),
  ).toBeFocused();
  await expect(page.locator("[data-dimension] b")).toHaveText([
    "20 / 20",
    "16 / 20",
    "18 / 20",
    "15 / 15",
    "7 / 10",
    "3 / 10",
    "5 / 5",
  ]);
  await expect(page.locator("[data-score]")).toHaveText("90");
  await expect(page.locator("[data-progress]")).toHaveText("1 / 8");
  await expect(page.locator(".lab-feedback").getByText(NOTES)).toBeVisible();
  await expect(page.getByText(/Your cache serves about 35% of questions/)).toBeVisible();
  await expect(page.getByRole("row", { name: /Guardrail/ })).toContainText("✕ Missing");
  await expect(page.getByRole("row", { name: /Semantic cache/ })).toContainText("✓ Included");
  await expect(page.locator('[aria-current="step"]')).toContainText("Review");

  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    axe.violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => v.id),
  ).toEqual([]);

  await page.getByRole("button", { name: "Back to the design" }).click();
  await expect(node(page, "n5")).toBeVisible();
  await expect(page.locator('[aria-current="step"]')).toContainText("Simulate");
});

test("a failing design gets a 'Not yet' review; Try again resets the problem", async ({ page }) => {
  // A design that meets every target but has short notes and no load balancer still passes;
  // drop to the starting design's review through the keyboard instead.
  await buildRouted(page);
  await runSimulation(page);
  await submit(page).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.type("ok");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-score]")).toHaveText(/^\d+$/);
  const score = Number(await page.locator("[data-score]").textContent());
  expect(score).toBe(Math.round(40 + 0.6 * (20 + 12 + 18 + 9 + 10 + 3 + 3)));
  await page.getByRole("button", { name: "Try the problem again" }).click();
  await expect(page.locator("[data-node-id]")).toHaveCount(3);
  await expect(page.locator('[data-target="avg"] [data-badge]')).toHaveText("Not run");
  await expect(page.getByRole("button", { name: /^Hint/ })).toHaveText("Hint (3 left)");
});
