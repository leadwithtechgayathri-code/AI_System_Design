import { expect, test, type Locator, type Page } from "@playwright/test";
import { boardPos, coach, connections, node, openProblem } from "./canvas";

/** Presses Tab (or Shift+Tab) until the element has focus, as a keyboard user would. */
async function tabTo(page: Page, target: Locator, back = false) {
  for (let i = 0; i < 80; i++) {
    if (await target.evaluate((el) => el === document.activeElement).catch(() => false)) return;
    await page.keyboard.press(back ? "Shift+Tab" : "Tab");
  }
  throw new Error("Could not reach the element with Tab");
}

test.beforeEach(async ({ page }) => openProblem(page));

test("add from the palette with Enter; focus moves to the new component", async ({ page }) => {
  await tabTo(page, page.getByRole("button", { name: "Add Semantic cache" }));
  await page.keyboard.press("Enter");
  await expect(node(page, "n1")).toBeFocused();
  await expect(node(page, "n1")).toHaveAccessibleName("Semantic cache");
});

test("connect with Enter on the source, then Enter on the target", async ({ page }) => {
  await tabTo(page, page.getByRole("button", { name: "Add Semantic cache" }));
  await page.keyboard.press("Enter");
  await tabTo(page, node(page, "a"), true);
  await page.keyboard.press("Enter");
  await expect(coach(page)).toHaveText("Choose where requests go next");
  await expect(node(page, "a")).toHaveAccessibleName("App server, connecting from here");
  await tabTo(page, node(page, "n1"));
  await page.keyboard.press("Enter");
  await expect(coach(page)).toHaveText("Connected");
  await expect(connections(page).last()).toHaveText("App server → Semantic cache");
});

test("Escape, or Enter again on the source, cancels a connection", async ({ page }) => {
  await tabTo(page, node(page, "a"));
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(coach(page)).toHaveText("Connection cancelled");
  await page.keyboard.press("Enter");
  await page.keyboard.press(" ");
  await expect(coach(page)).toHaveText("Connection cancelled");
  await expect(connections(page)).toHaveCount(2);
});

test("arrow keys move a component; one Undo puts it back", async ({ page }) => {
  await tabTo(page, node(page, "a"));
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  expect(await boardPos(page, "a")).toEqual({ x: 220, y: 240 });
  await tabTo(page, page.getByRole("button", { name: "Undo" }), true);
  await page.keyboard.press("Enter");
  expect(await boardPos(page, "a")).toEqual({ x: 200, y: 230 });
});

test("Delete removes a component and keeps focus on the canvas; Users cannot be removed", async ({
  page,
}) => {
  await tabTo(page, node(page, "c"));
  await page.keyboard.press("Delete");
  await expect(node(page, "c")).toHaveCount(1);
  await tabTo(page, node(page, "a"));
  await page.keyboard.press("Delete");
  await expect(node(page, "a")).toHaveCount(0);
  await expect(page.locator("#stage")).toBeFocused();
  await expect(coach(page)).toHaveText("Component removed");
});

test("switch the model size and remove with the × button by keyboard", async ({ page }) => {
  await tabTo(page, page.getByRole("button", { name: "Large model, switch to small" }));
  await page.keyboard.press("Enter");
  await expect(node(page, "l1")).toHaveAccessibleName("LLM, small model");
  const remove = page.getByRole("button", { name: "Remove LLM, small model" });
  await tabTo(page, remove);
  await expect(remove).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(node(page, "l1")).toHaveCount(0);
});

test("remove connections from the Connections list; focus stays in the list", async ({ page }) => {
  const first = page.getByRole("button", { name: "Remove connection from Users to App server" });
  await tabTo(page, first);
  await page.keyboard.press("Enter");
  await expect(connections(page)).toHaveText(["App server → LLM, large model"]);
  const next = page.getByRole("button", {
    name: "Remove connection from App server to LLM, large model",
  });
  await expect(next).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".lab-conns")).toHaveText("No connections yet");
  await expect(page.locator(".lab-conns")).toBeFocused();
});

test("Reset by keyboard restores the starting design", async ({ page }) => {
  await tabTo(page, page.getByRole("button", { name: "Add Monitoring" }));
  await page.keyboard.press("Enter");
  await tabTo(page, page.getByRole("button", { name: "Reset" }), true);
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-node-id]")).toHaveCount(3);
  await expect(coach(page)).toHaveText("Back to the starting design");
});

test("the canvas explains its keyboard controls", async ({ page }) => {
  await expect(page.getByRole("group", { name: "Design canvas" })).toHaveAccessibleDescription(
    /Tab to a component, press Enter to start a connection/,
  );
  await expect(page.getByRole("status")).toContainText("Read the brief, then fix the design");
});
