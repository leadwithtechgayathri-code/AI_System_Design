import { expect, test, type Page } from "@playwright/test";
import { PROBLEM } from "./paths";

async function boxes(page: Page) {
  const get = async (panel: string) => {
    const box = await page.locator(`[data-panel="${panel}"]`).boundingBox();
    if (!box) throw new Error(`${panel} panel not visible`);
    return box;
  };
  return { brief: await get("brief"), canvas: await get("canvas"), results: await get("results") };
}

async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

for (const { width, cols } of [
  { width: 1440, cols: [300, 320] },
  { width: 1180, cols: [270, 290] },
]) {
  test(`${width}px: three columns side by side`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(PROBLEM);
    const { brief, canvas, results } = await boxes(page);
    expect(brief.width).toBeCloseTo(cols[0]!, 0);
    expect(results.width).toBeCloseTo(cols[1]!, 0);
    expect(canvas.x).toBeCloseTo(brief.x + brief.width, 0);
    expect(results.x).toBeCloseTo(canvas.x + canvas.width, 0);
    expect(brief.y).toBe(canvas.y);
    await expectNoSidewaysScroll(page);
  });
}

for (const width of [900, 390]) {
  test(`${width}px: panels stack as brief, canvas, results`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(PROBLEM);
    const { brief, canvas, results } = await boxes(page);
    for (const box of [brief, canvas, results]) expect(box.width).toBeCloseTo(width, 0);
    expect(canvas.y).toBeGreaterThanOrEqual(brief.y + brief.height - 1);
    expect(results.y).toBeGreaterThanOrEqual(canvas.y + canvas.height - 1);
    expect(canvas.height).toBeGreaterThanOrEqual(300);
    await expectNoSidewaysScroll(page);
  });
}
