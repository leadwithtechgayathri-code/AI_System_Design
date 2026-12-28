import { devices, expect, test } from "@playwright/test";
import {
  boardPos,
  center,
  coach,
  connections,
  node,
  openProblem,
  port,
  touchDrag,
  wire,
} from "./canvas";

test.use({ ...devices["Pixel 7"], viewport: { width: 390, height: 844 } });

test.beforeEach(async ({ page }) => openProblem(page));

test("tap a palette item to add it", async ({ page }) => {
  await page.getByRole("button", { name: "Add Guardrail" }).tap();
  await expect(node(page, "n1")).toHaveAccessibleName("Guardrail");
  await expect(coach(page)).toHaveText("Component added");
});

test("drag a palette item onto the board with a finger", async ({ page }) => {
  const from = await center(page.getByRole("button", { name: "Add Load balancer" }));
  const app = await center(node(page, "a"));
  await touchDrag(page, from, { x: app.x, y: app.y + 100 });
  await expect(node(page, "n1")).toHaveAccessibleName("Load balancer");
});

test("tap a port, then a component, to connect them", async ({ page }) => {
  await port(page, "a").tap();
  await expect(coach(page)).toHaveText("Choose where requests go next");
  await page.getByRole("button", { name: "Add Semantic cache" }).tap();
  await port(page, "a").tap();
  await node(page, "n1").tap();
  await expect(connections(page).last()).toHaveText("App server → Semantic cache");
});

test("drag a component with a finger", async ({ page }) => {
  const before = await boardPos(page, "a");
  const from = await center(node(page, "a").locator(".lab-node-icon"));
  await touchDrag(page, from, { x: from.x + 40, y: from.y + 80 });
  const after = await boardPos(page, "a");
  expect(after.y).toBeGreaterThan(before.y + 50);
});

test("tap a wire, the × button and the size button", async ({ page }) => {
  await node(page, "l1").scrollIntoViewIfNeeded();
  const mid = await wire(page, "a", "l1").evaluate((el) => {
    const p = el as SVGPathElement;
    const pt = p.getPointAtLength(p.getTotalLength() / 2);
    const m = p.getScreenCTM()!;
    return { x: pt.x * m.a + m.e, y: pt.y * m.d + m.f };
  });
  await page.touchscreen.tap(mid.x, mid.y);
  await expect(connections(page)).toHaveText(["Users → App server"]);

  await page.getByRole("button", { name: "Large model, switch to small" }).tap();
  await expect(node(page, "l1")).toHaveAccessibleName("LLM, small model");

  await expect(page.getByRole("button", { name: "Remove App server" })).toBeVisible();
  await page.getByRole("button", { name: "Remove App server" }).tap();
  await expect(node(page, "a")).toHaveCount(0);

  await page.getByRole("button", { name: "Undo" }).tap();
  await expect(node(page, "a")).toHaveCount(1);
  await page.getByRole("button", { name: "Reset" }).tap();
  await expect(connections(page)).toHaveCount(2);
});

test("on a phone the board is 75% and swipes sideways, without moving components", async ({
  page,
}) => {
  const stage = page.locator("#stage");
  await stage.scrollIntoViewIfNeeded();
  const zoom = await page
    .locator(".react-flow__viewport")
    .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
  expect(zoom).toBe(0.75);
  expect(await stage.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  const box = (await stage.boundingBox())!;
  // An empty spot near the top of the board.
  const start = { x: box.x + box.width - 40, y: box.y + 30 };
  await touchDrag(page, start, { x: start.x - 200, y: start.y });
  expect(await stage.evaluate((el) => el.scrollLeft)).toBeGreaterThan(100);
  expect(await boardPos(page, "a")).toEqual({ x: 200, y: 230 });
});

test("components keep 44px touch targets for the port, × and size button", async ({ page }) => {
  for (const sel of [".lab-port", ".lab-del", ".lab-tier"]) {
    const size = await page
      .locator(`[data-node-id="${sel === ".lab-tier" ? "l1" : "a"}"] ${sel}`)
      .evaluate((el) => {
        const after = getComputedStyle(el, "::after");
        return [parseFloat(after.width), parseFloat(after.height)];
      });
    expect(size).toEqual([44, 44]);
  }
});
