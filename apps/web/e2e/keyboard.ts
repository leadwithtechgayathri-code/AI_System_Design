import { expect, type Locator, type Page } from "@playwright/test";
import { coach, node } from "./canvas";

/** Presses Tab (or Shift+Tab) until the element has focus, as a keyboard user would. */
export async function tabTo(page: Page, target: Locator, back = false) {
  for (let i = 0; i < 150; i++) {
    if (await target.evaluate((el) => el === document.activeElement).catch(() => false)) return;
    await page.keyboard.press(back ? "Shift+Tab" : "Tab");
  }
  throw new Error("Could not reach the element with Tab");
}

export async function kbPress(page: Page, target: Locator, back = false) {
  await tabTo(page, target, back);
  await page.keyboard.press("Enter");
}

export async function kbAdd(page: Page, name: string) {
  await kbPress(page, page.getByRole("button", { name: `Add ${name}` }));
}

/** Enter on the source component, then Enter on the target. */
export async function kbConnect(page: Page, from: string, to: string) {
  await kbPress(page, node(page, from), true);
  await expect(coach(page)).toHaveText("Choose where requests go next");
  await kbPress(page, node(page, to));
  await expect(coach(page)).toHaveText("Connected");
}

export async function kbDisconnect(page: Page, from: string, to: string) {
  await kbPress(
    page,
    page.getByRole("button", { name: `Remove connection from ${from} to ${to}` }),
  );
}

/** Run simulation by keyboard, and wait for the results. */
export async function kbRun(page: Page) {
  await kbPress(page, page.getByRole("button", { name: "Run simulation" }), true);
  await expect(coach(page)).toHaveText(/targets met/, { timeout: 15000 });
}

/** Submit for review with notes, by keyboard only. */
export async function kbSubmit(page: Page, notes: string) {
  await kbPress(page, page.locator(".lab-results-submit"));
  await expect(page.getByRole("dialog", { name: "Submit for review" })).toBeVisible();
  await page.keyboard.type(notes);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
}
