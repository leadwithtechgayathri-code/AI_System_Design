import { expect, test } from "@playwright/test";
import {
  boardPos,
  center,
  clickWire,
  coach,
  connections,
  mouseDrag,
  node,
  openProblem,
  port,
} from "./canvas";

test.beforeEach(async ({ page }) => openProblem(page));

test("starts from the starting design with its connections listed", async ({ page }) => {
  await expect(page.locator("[data-node-id]")).toHaveCount(3);
  await expect(connections(page)).toHaveText([
    "Users → App server",
    "App server → LLM, large model",
  ]);
  await expect(coach(page)).toHaveText("Read the brief, then fix the design");
});

test("click a palette item to add it to its slot", async ({ page }) => {
  await page.getByRole("button", { name: "Add Semantic cache" }).click();
  await expect(node(page, "n1")).toHaveAccessibleName("Semantic cache");
  expect(await boardPos(page, "n1")).toEqual({ x: 390, y: 350 });
  await expect(coach(page)).toHaveText("Component added");
  await expect(page.locator('[aria-current="step"]')).toContainText("Design");
});

test("drag a palette item onto the canvas to drop it at the pointer", async ({ page }) => {
  const from = await center(page.getByRole("button", { name: "Add Vector DB" }));
  const app = await center(node(page, "a"));
  // Below the App server, well inside the board.
  const to = { x: app.x + 120, y: app.y + 90 };
  await mouseDrag(page, from, to);
  await expect(node(page, "n1")).toHaveAccessibleName("Vector DB");
  const dropped = await center(node(page, "n1"));
  expect(Math.abs(dropped.x - to.x)).toBeLessThan(4);
  expect(Math.abs(dropped.y - to.y)).toBeLessThan(4);
});

test("drag from a port to a component to connect them", async ({ page }) => {
  await page.getByRole("button", { name: "Add Semantic cache" }).click();
  await mouseDrag(page, await center(port(page, "a")), await center(node(page, "n1")));
  await expect(connections(page).last()).toHaveText("App server → Semantic cache");
  await expect(coach(page)).toHaveText("Connected");
  await expect(page.locator('.react-flow__edge[data-id="a>n1"]')).toHaveCount(1);
});

test("click a port, then a component, to connect them; Escape or the background cancels", async ({
  page,
}) => {
  await port(page, "l1").click();
  await expect(coach(page)).toHaveText("Choose where requests go next");
  await expect(node(page, "l1")).toHaveAccessibleName("LLM, large model, connecting from here");
  await page.keyboard.press("Escape");
  await expect(coach(page)).toHaveText("Connection cancelled");

  await port(page, "l1").click();
  await page.locator(".react-flow__pane").click({ position: { x: 20, y: 20 } });
  await expect(coach(page)).toHaveText("Connection cancelled");

  await port(page, "l1").click();
  await node(page, "a").click();
  await expect(connections(page).last()).toHaveText("LLM, large model → App server");
});

test("the board stays put while the guidance message changes", async ({ page }) => {
  const before = await center(port(page, "l1"));
  await page.mouse.move(before.x, before.y);
  await page.mouse.down();
  await expect(coach(page)).toHaveText("Choose where requests go next");
  expect(await center(port(page, "l1"))).toEqual(before);
  await page.mouse.up();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Add Semantic cache" }).click();
  expect(await center(port(page, "l1"))).toEqual(before);
});

test("a connection into Users is refused with a reason", async ({ page }) => {
  await port(page, "a").click();
  await node(page, "c").click();
  await expect(coach(page)).toHaveText("Not connected");
  await expect(page.locator(".lab-coach p")).toHaveText(
    "Users start every request; they cannot receive one.",
  );
  await expect(connections(page)).toHaveCount(2);
});

test("drag a component to move it; Undo moves it back", async ({ page }) => {
  const before = await boardPos(page, "l1");
  // Grab the icon: the middle of an LLM is its size button.
  const from = await center(node(page, "l1").locator(".lab-node-icon"));
  await mouseDrag(page, from, { x: from.x - 60, y: from.y + 100 });
  const after = await boardPos(page, "l1");
  expect(after.y).toBeGreaterThan(before.y + 50);
  await page.getByRole("button", { name: "Undo" }).click();
  expect(await boardPos(page, "l1")).toEqual(before);
});

test("click a wire to remove it", async ({ page }) => {
  await clickWire(page, "a", "l1");
  await expect(connections(page)).toHaveText(["Users → App server"]);
  await expect(coach(page)).toHaveText("Connection removed");
});

test("the × button removes a component and its wires", async ({ page }) => {
  await node(page, "a").hover();
  await page.getByRole("button", { name: "Remove App server" }).click();
  await expect(node(page, "a")).toHaveCount(0);
  await expect(page.locator(".lab-conns")).toHaveText("No connections yet");
  await expect(page.getByRole("button", { name: "Remove Users" })).toHaveCount(0);
});

test("the model-size button switches between large and small", async ({ page }) => {
  await page.getByRole("button", { name: "Large model, switch to small" }).click();
  await expect(node(page, "l1")).toHaveAccessibleName("LLM, small model");
  await expect(node(page, "l1")).toContainText("Small model");
});

test("Undo reverses changes one at a time, and Reset restores the starting design", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Add Guardrail" }).click();
  await page.getByRole("button", { name: "Add Monitoring" }).click();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.locator("[data-node-id]")).toHaveCount(4);
  await expect(coach(page)).toHaveText("Undone");
  await clickWire(page, "a", "l1");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.locator("[data-node-id]")).toHaveCount(3);
  await expect(connections(page)).toHaveCount(2);
  await expect(coach(page)).toHaveText("Back to the starting design");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(coach(page)).toHaveText("Nothing to undo");
});

test("every component's name and subtitle fit inside it", async ({ page }) => {
  for (const name of await page
    .locator(".lab-pal")
    .evaluateAll((b) => b.map((x) => x.getAttribute("aria-label")!))) {
    await page.getByRole("button", { name }).click();
  }
  // Measure with the real font: before it loads, the browser lays text out in a wider fallback.
  await page.evaluate(() => document.fonts.ready);
  const overflowing = await page.locator(".lab-node-text > *").evaluateAll((els) =>
    els.flatMap((e) => {
      const range = document.createRange();
      range.selectNodeContents(e);
      const port = e.closest(".lab-node")!.querySelector(".lab-port")!.getBoundingClientRect();
      const gap = port.left - range.getBoundingClientRect().right;
      return gap < 0
        ? [
            `${e.textContent} (${gap.toFixed(1)}px, ${getComputedStyle(e).fontFamily.split(",")[0]})`,
          ]
        : [];
    }),
  );
  expect(overflowing).toEqual([]);
});
