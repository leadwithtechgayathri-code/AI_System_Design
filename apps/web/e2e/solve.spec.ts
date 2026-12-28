import { expect, test } from "@playwright/test";
import { coach, node, openProblem } from "./canvas";
import { kbAdd, kbConnect, kbDisconnect, kbPress, kbRun, kbSubmit } from "./keyboard";
import { add, buildRouted, connect, disconnect, runSimulation } from "./sim";

const SLOW = "/problems/why-is-my-ai-feature-slow";
const NOTES_1 =
  "Retrieval grounds answers; the cache and router cut cost; the load balancer survives sale day.";
const NOTES_2 =
  "The cache was off the request path; I wired it in and switched to a small model for short questions.";

test.use({ reducedMotion: "reduce" });

async function openSlow(page: import("@playwright/test").Page) {
  await page.goto(SLOW);
  await expect(node(page, "k")).toBeVisible();
}

async function submitByMouse(page: import("@playwright/test").Page, notes: string) {
  await page.locator(".lab-results-submit").click();
  await page.getByLabel("Your design notes").fill(notes);
  await page.getByRole("button", { name: "Send to reviewer" }).click();
}

test.describe("solve both problems with the mouse", () => {
  test("returns-policy bot: score 90", async ({ page }) => {
    await openProblem(page);
    await buildRouted(page);
    await add(page, "Load balancer");
    await connect(page, "c", "n5");
    await connect(page, "n5", "a");
    await disconnect(page, "Users", "App server");
    await runSimulation(page);
    await expect(coach(page)).toHaveText("All four targets met");
    await submitByMouse(page, NOTES_1);
    await expect(page.locator("[data-score]")).toHaveText("90");
  });

  test("why is my AI feature slow: wire in the cache, switch to small, score 93", async ({
    page,
  }) => {
    await openSlow(page);
    await runSimulation(page);
    await expect(coach(page)).toHaveText("1 of 3 targets met");
    await expect(page.locator('[data-target="avg"] [data-value]')).toHaveText("3.7 s");
    await expect(page.locator('[data-target="cost"] [data-value]')).toHaveText("₹11,000");
    await connect(page, "a", "k");
    await connect(page, "k", "l1");
    await disconnect(page, "App server", "LLM, large model");
    await page.getByRole("button", { name: "Large model, switch to small" }).click();
    await runSimulation(page);
    await expect(coach(page)).toHaveText("All three targets met");
    await expect(page.locator('[data-target="avg"] [data-value]')).toHaveText("0.8 s");
    await expect(page.locator('[data-target="cost"] [data-value]')).toHaveText("₹4,085");
    await submitByMouse(page, NOTES_2);
    await expect(page.locator("[data-score]")).toHaveText("93");
    await expect(
      page.getByRole("heading", { name: "Passed: fast enough, and still affordable" }),
    ).toBeVisible();
    await expect(page.getByText("L1 Fresher progress")).toBeVisible();
  });
});

test.describe("solve both problems with the keyboard only", () => {
  test("returns-policy bot: score 90", async ({ page }) => {
    await openProblem(page);
    await kbAdd(page, "Vector DB"); // n1
    await kbAdd(page, "Semantic cache"); // n2
    await kbAdd(page, "Model router"); // n3
    await kbAdd(page, "LLM (small)"); // n4
    await kbAdd(page, "Load balancer"); // n5
    await kbConnect(page, "a", "n1");
    await kbConnect(page, "a", "n2");
    await kbConnect(page, "n2", "n3");
    await kbConnect(page, "n3", "n4");
    await kbConnect(page, "n3", "l1");
    await kbConnect(page, "c", "n5");
    await kbConnect(page, "n5", "a");
    await kbDisconnect(page, "App server", "LLM, large model");
    await kbDisconnect(page, "Users", "App server");
    await kbRun(page);
    await expect(coach(page)).toHaveText("All four targets met");
    await kbSubmit(page, NOTES_1);
    await expect(page.locator("[data-score]")).toHaveText("90");
    await expect(
      page.getByRole("heading", { name: "Passed: a sound, affordable design" }),
    ).toBeFocused();
  });

  test("why is my AI feature slow: score 93", async ({ page }) => {
    await openSlow(page);
    await kbConnect(page, "a", "k");
    await kbConnect(page, "k", "l1");
    await kbDisconnect(page, "App server", "LLM, large model");
    await kbPress(page, page.getByRole("button", { name: "Large model, switch to small" }), true);
    await kbRun(page);
    await expect(coach(page)).toHaveText("All three targets met");
    await kbSubmit(page, NOTES_2);
    await expect(page.locator("[data-score]")).toHaveText("93");
  });
});

test("the second problem is content only: it has no guided run, and the home page lists both", async ({
  page,
}) => {
  await openSlow(page);
  await expect(page.getByRole("button", { name: "Watch a guided run" })).toHaveCount(0);
  await expect(page.getByRole("list", { name: "About this problem" })).toContainText("L1 Fresher");
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Why is my AI feature slow\?/ })).toContainText(
    "L1 Fresher · Fix · About 20 min",
  );
  await expect(page.getByRole("link", { name: /Returns-policy support bot/ })).toBeVisible();
});
