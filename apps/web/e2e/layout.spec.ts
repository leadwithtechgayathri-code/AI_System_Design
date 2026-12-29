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
  { width: 1366, cols: [260, 280] },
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
  test(`${width}px: one panel at a time, full width`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(PROBLEM);
    const tabs = page.getByRole("group", { name: "Show" });
    for (const [tab, panel] of [
      ["Brief", "brief"],
      ["Design", "canvas"],
      ["Results", "results"],
    ] as const) {
      await tabs.getByRole("button", { name: tab }).click();
      for (const p of ["brief", "canvas", "results"])
        await expect(page.locator(`[data-panel="${p}"]`)).toBeVisible({ visible: p === panel });
      const box = (await page.locator(`[data-panel="${panel}"]`).boundingBox())!;
      expect(box.width).toBeCloseTo(width, 0);
      await expectNoSidewaysScroll(page);
    }
  });
}

test("1366×768: the whole design and every component to add are visible", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(PROBLEM);
  await expect(page.locator('[data-node-id="l1"]')).toBeVisible();
  const stage = page.locator("#stage");
  expect(
    await stage.evaluate((e) => [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]),
  ).toEqual([0, 0]);
  expect((await stage.boundingBox())!.height).toBeGreaterThan(400);
  for (const chip of await page.locator(".lab-pal").all())
    await expect(chip).toBeInViewport({ ratio: 1 });
});
