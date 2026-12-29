import { expect, type Locator, type Page } from "@playwright/test";
import { PROBLEM } from "./paths";

export const node = (page: Page, id: string) => page.locator(`[data-node-id="${id}"]`);
export const port = (page: Page, id: string) => node(page, id).locator(".lab-port");
export const coach = (page: Page) => page.locator(".lab-coach b");
export const connections = (page: Page) => page.locator(".lab-conns li span");
export const wire = (page: Page, from: string, to: string) =>
  page.locator(`.react-flow__edge[data-id="${from}>${to}"] .lab-wire-hit`);

/** Clicks the middle of a wire (a straight wire has no height, so locator.click() calls it invisible). */
export async function clickWire(page: Page, from: string, to: string) {
  const p = await wire(page, from, to).evaluate((el) => {
    const path = el as SVGPathElement;
    const mid = path.getPointAtLength(path.getTotalLength() / 2);
    const m = path.getScreenCTM()!;
    return { x: mid.x * m.a + m.e, y: mid.y * m.d + m.f };
  });
  await page.mouse.click(p.x, p.y);
}

/** On small screens the canvas is behind the Design tab. */
export async function openDesignTab(page: Page) {
  const tab = page.getByRole("group", { name: "Show" }).getByRole("button", { name: "Design" });
  if (await tab.isVisible()) await tab.click();
}

export async function openProblem(page: Page) {
  await page.goto(PROBLEM);
  await openDesignTab(page);
  await expect(node(page, "a")).toBeVisible();
}

/** Centre of an element on screen, scrolling it into view first (the phone board scrolls sideways). */
export async function center(l: Locator) {
  await l.scrollIntoViewIfNeeded();
  const b = (await l.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

/** Board position of a component, read from React Flow's transform. */
export async function boardPos(page: Page, id: string) {
  return page.locator(`.react-flow__node[data-id="${id}"]`).evaluate((el) => {
    const m = new DOMMatrix(getComputedStyle(el).transform);
    return { x: Math.round(m.m41), y: Math.round(m.m42) };
  });
}

/** A mouse drag in small steps, so pointer-move handlers see the movement. */
export async function mouseDrag(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + (to.x - from.x) / 2, from.y + (to.y - from.y) / 2, { steps: 8 });
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
}

/** A one-finger drag through Chrome's touch input, which the page sees as touch pointer events. */
export async function touchDrag(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  const cdp = await page.context().newCDPSession(page);
  const point = (p: { x: number; y: number }) => [{ x: p.x, y: p.y, id: 1 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: point(from) });
  for (let i = 1; i <= 12; i++) {
    const p = { x: from.x + ((to.x - from.x) * i) / 12, y: from.y + ((to.y - from.y) * i) / 12 };
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: point(p) });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
}
