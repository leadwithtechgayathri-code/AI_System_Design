import { expect, test } from "@playwright/test";
import { coach, node, openProblem } from "./canvas";
import {
  add,
  buildRagCache,
  buildRouted,
  connect,
  disconnect,
  expectTargets,
  runSimulation,
  runStress,
  stressButton,
} from "./sim";

test.describe("results match the spec's reference designs", () => {
  test.use({ reducedMotion: "reduce" });
  test.beforeEach(async ({ page }) => openProblem(page));

  test("starting design: 3.7 s, ₹1,14,000, High, 0.2%", async ({ page }) => {
    await expectTargets(page, ["–", "–", "–", "–"], ["Not run", "Not run", "Not run", "Not run"]);
    await runSimulation(page);
    await expectTargets(
      page,
      ["3.7 s", "₹1,14,000", "High", "0.2%"],
      ["Missed", "Missed", "Missed", "Met"],
    );
    await expect(coach(page)).toHaveText("1 of 4 targets met");
    await expect(page.locator(".lab-coach p")).toHaveText(
      /^Missed: average response, monthly cost, hallucination risk\./,
    );
    await expect(page.locator('[data-money="llm"]')).toHaveText("₹1,12,500");
    await expect(page.locator('[data-money="infra"]')).toHaveText("₹1,500");
    await expect(page.locator(".lab-log li").first()).toHaveText(
      "Every question went to the large model: ₹1,12,500 a month in LLM calls",
    );
    await expect(node(page, "a")).toContainText("48% load");
    // Targets are missed, so the next job is the design; "Design" is not ticked for doing nothing.
    await expect(page.locator('[aria-current="step"]')).toHaveText("2Design");
  });

  test("+ vector DB + cache: 2.6 s, ₹95,250, Low, 0.2%", async ({ page }) => {
    await buildRagCache(page);
    await runSimulation(page);
    await expectTargets(
      page,
      ["2.6 s", "₹95,250", "Low", "0.2%"],
      ["Missed", "Missed", "Met", "Met"],
    );
  });

  test("+ router with both models: 1.4 s, ₹41,696, Low, 0.2%", async ({ page }) => {
    await buildRouted(page);
    await runSimulation(page);
    await expectTargets(page, ["1.4 s", "₹41,696", "Low", "0.2%"], ["Met", "Met", "Met", "Met"]);
    await expect(coach(page)).toHaveText("All four targets met");
  });
});

test.describe("stress tests", () => {
  test.use({ reducedMotion: "reduce" });
  test.beforeEach(async ({ page }) => openProblem(page));

  test("the spike overloads one App server; a load balancer survives it", async ({ page }) => {
    await runStress(page, "spike");
    await expect(stressButton(page, "spike")).toContainText("✕ Failed");
    await expect(coach(page)).toHaveText("Stress test failed");
    await expect(page.locator(".lab-log li").first()).toContainText("79% of requests failed");
    await expect(node(page, "a")).toContainText("480% load, overloaded");

    await add(page, "Load balancer"); // n1
    await connect(page, "c", "n1");
    await connect(page, "n1", "a");
    await disconnect(page, "Users", "App server");
    await runStress(page, "spike");
    await expect(stressButton(page, "spike")).toContainText("✓ Survived");
    await expect(coach(page)).toHaveText("Stress test survived");
  });

  test("an outage takes down the large model; a router falls back to the small one", async ({
    page,
  }) => {
    await runStress(page, "outage");
    await expect(stressButton(page, "outage")).toContainText("✕ Failed");
    await expect(node(page, "l1")).toContainText("Provider down");
    await buildRouted(page);
    await runStress(page, "outage");
    await expect(stressButton(page, "outage")).toContainText("✓ Survived");
  });

  test("prompt injection needs a guardrail", async ({ page }) => {
    await runStress(page, "inject");
    await expect(stressButton(page, "inject")).toContainText("✕ Failed");
    await add(page, "Guardrail"); // n1
    await connect(page, "a", "n1");
    await connect(page, "n1", "l1");
    await disconnect(page, "App server", "LLM, large model");
    await runStress(page, "inject");
    await expect(stressButton(page, "inject")).toContainText("✓ Survived");
  });
});

test.describe("running", () => {
  test("an invalid design does not run and says why", async ({ page }) => {
    await openProblem(page);
    await disconnect(page, "App server", "LLM, large model");
    await page.getByRole("button", { name: "Run simulation" }).click();
    await expect(coach(page)).toHaveText("The design cannot run yet");
    await expect(page.locator(".lab-coach p")).toHaveText(/never reach a model/);
    await expect(page.locator('[data-target="avg"] [data-badge]')).toHaveText("Not run");
  });

  test("runs in a Web Worker, animates packets and locks editing until done", async ({ page }) => {
    const workers: string[] = [];
    page.on("worker", (w) => workers.push(w.url()));
    await openProblem(page);
    await page.getByRole("button", { name: "Run simulation" }).click();
    await expect(coach(page)).toHaveText("Simulation running");
    await expect(page.locator(".lab-sim-layer .lab-pk-q").first()).toBeAttached();
    await expect(page.locator(".lab-palette")).toBeHidden();
    for (const name of ["Run simulation", "Undo", "Reset"]) {
      await expect(
        page.getByRole("button", {
          name: new RegExp(name === "Run simulation" ? "Running" : name),
        }),
      ).toBeDisabled();
    }
    await expect(page.locator(".lab-wire-flow").first()).toBeAttached();
    await expect(page.getByRole("button", { name: "Run simulation" })).toBeEnabled({
      timeout: 15000,
    });
    // The simulation ran off the main thread (the bundler renames the worker file).
    expect(workers).toHaveLength(1);
    expect(Number(await page.locator('[data-count="sent"]').textContent())).toBeGreaterThan(10);
    await expect(page.locator('[data-target="avg"] [data-value]')).toHaveText("3.7 s");
    await expect(page.locator(".lab-sim-layer .lab-pk-q")).toHaveCount(0);
  });

  test("with reduced motion: the same results, no packets", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openProblem(page);
    let packets = 0;
    await page.exposeFunction("countPackets", (n: number) => (packets = Math.max(packets, n)));
    await page.evaluate(() => {
      new MutationObserver(() =>
        (window as unknown as { countPackets(n: number): void }).countPackets(
          document.querySelectorAll(".lab-sim-layer circle").length,
        ),
      ).observe(document.body, { subtree: true, childList: true });
    });
    await runSimulation(page);
    await expect(page.locator('[data-target="avg"] [data-value]')).toHaveText("3.7 s");
    await expect(page.locator('[data-count="sent"]')).toHaveText("15");
    expect(packets).toBe(0);
    await expect(page.locator(".lab-wire-flow")).toHaveCount(0);
  });

  test("editing after a run clears component states but keeps the results", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openProblem(page);
    await runSimulation(page);
    await expect(node(page, "a")).toContainText("48% load");
    await add(page, "Monitoring");
    await expect(node(page, "a")).not.toContainText("48% load");
    await expect(page.locator('[data-target="avg"] [data-value]')).toHaveText("3.7 s");
  });
});
