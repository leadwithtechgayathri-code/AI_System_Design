import { expect, type Page } from "@playwright/test";
import { coach, node, port } from "./canvas";

export const targetValue = (page: Page, id: string) =>
  page.locator(`[data-target="${id}"] [data-value]`);
export const badge = (page: Page, id: string) => page.locator(`[data-target="${id}"] [data-badge]`);
export const stressButton = (page: Page, id: string) => page.locator(`[data-stress="${id}"]`);

export async function add(page: Page, name: string) {
  await page.getByRole("button", { name: `Add ${name}` }).click();
}

/** Connects two components: click the source's port, then the target. */
export async function connect(page: Page, from: string, to: string) {
  await port(page, from).click();
  await node(page, to).locator(".lab-node-icon").click();
  await expect(coach(page)).toHaveText("Connected");
}

export async function disconnect(page: Page, from: string, to: string) {
  await page.getByRole("button", { name: `Remove connection from ${from} to ${to}` }).click();
}

/** Presses Run simulation and waits until the run has finished. */
export async function runSimulation(page: Page) {
  const run = page.getByRole("button", { name: "Run simulation" });
  await run.click();
  await expect(page.getByRole("button", { name: "Run simulation" })).toBeEnabled({
    timeout: 15000,
  });
  await expect(coach(page)).toHaveText(/targets met|cannot run/);
}

export async function runStress(page: Page, id: string) {
  await stressButton(page, id).click();
  await expect(stressButton(page, id).locator("em")).toHaveText(/Survived|Failed/, {
    timeout: 15000,
  });
}

/** The spec's second reference design: + vector DB + semantic cache, large model only. */
export async function buildRagCache(page: Page) {
  await add(page, "Vector DB"); // n1
  await add(page, "Semantic cache"); // n2
  await connect(page, "a", "n1");
  await connect(page, "a", "n2");
  await connect(page, "n2", "l1");
  await disconnect(page, "App server", "LLM, large model");
}

/** The spec's third reference design: + model router with a small and a large model. */
export async function buildRouted(page: Page) {
  await buildRagCache(page);
  await add(page, "Model router"); // n3
  await add(page, "LLM (small)"); // n4
  await connect(page, "n2", "n3");
  await connect(page, "n3", "n4");
  await connect(page, "n3", "l1");
  await disconnect(page, "Semantic cache", "LLM, large model");
}

export async function expectTargets(page: Page, values: string[], badges: string[]) {
  const ids = ["avg", "cost", "hall", "err"];
  for (let i = 0; i < ids.length; i++) {
    await expect(targetValue(page, ids[i]!)).toHaveText(values[i]!);
    await expect(badge(page, ids[i]!)).toHaveText(badges[i]!);
  }
}
