import { expect, test } from "@playwright/test";
import { coach, node, openProblem } from "./canvas";
import { answerLesson } from "./lessons";
import { connect, disconnect, runSimulation } from "./sim";

const LESSON = "/lessons/how-a-question-travels";
const SLOW = "/problems/why-is-my-ai-feature-slow";
test.use({ reducedMotion: "reduce" });

test("a new learner: home → first problem → pass → next problem, and progress is kept", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Learn AI system design");
  const cards = page.locator("#path .home-card-title");
  await expect(cards).toHaveText([
    "Meet the building blocks",
    "How a question travels through an AI product",
    "Where the time goes",
    "Why is my AI feature slow?",
    "Why AI makes things up",
    "The bot that invents answers",
    "What each answer costs",
    "The bill that doubled",
    "When everyone arrives at once",
    "It broke on launch day",
    "Returns-policy support bot",
  ]);
  await page.getByRole("link", { name: "Start learning" }).click();
  await expect(page).toHaveURL(LESSON);
  await answerLesson(page, "how-a-question-travels");
  await page.getByRole("link", { name: "Next lesson →" }).click();
  await expect(page).toHaveURL("/lessons/where-the-time-goes");
  await answerLesson(page, "where-the-time-goes");
  await page.getByRole("link", { name: "Next problem →" }).click();
  await expect(page).toHaveURL(SLOW);

  // The checklist always marks one next step.
  const next = page.locator(".lab-tasks .is-next b");
  await expect(next).toHaveText("Run the design as it is");
  await runSimulation(page);
  await expect(next).toHaveText("Improve it until every target is met");
  await expect(page.getByRole("list", { name: "Progress" })).not.toContainText("Design (done)");
  await connect(page, "a", "k");
  await connect(page, "k", "l1");
  await disconnect(page, "App server", "LLM, large model");
  await page.getByRole("button", { name: "Large model, switch to small" }).click();
  await runSimulation(page);
  await expect(next).toHaveText("Submit it for review");
  await expect(page.getByRole("list", { name: "Progress" })).toContainText("Design (done)");

  await page.locator(".lab-results-submit").click();
  await page.getByRole("button", { name: "Send to reviewer" }).click();
  await expect(page.locator("[data-progress]")).toHaveText("1 / 4");
  await page.getByText("Compare with a sample answer").click();
  await expect(page.getByText(/add a router so they go to a large model/)).toBeVisible();
  await page.getByRole("link", { name: "Next lesson →" }).click();
  await expect(page).toHaveURL("/lessons/why-ai-makes-things-up");

  await page.getByRole("link", { name: /ProDev_AI System Design Lab/ }).click();
  await expect(page).toHaveURL("/");
  await page.reload();
  await expect(page.getByRole("link", { name: /Why is my AI feature slow/ })).toContainText(
    "✓ Passed",
  );
  await expect(page.getByRole("link", { name: "Continue learning" })).toHaveAttribute(
    "href",
    "/lessons/why-ai-makes-things-up",
  );
});

test("every component is explained, in the guide and when it is added", async ({ page }) => {
  await openProblem(page);
  await page.getByRole("button", { name: "What do these do?" }).click();
  const guide = page.getByRole("dialog", { name: "What each component does" });
  await expect(guide.getByRole("heading", { level: 4 })).toHaveCount(8);
  await expect(guide).toContainText("Remembers past answers.");
  await page.keyboard.press("Escape");
  await expect(guide).toBeHidden();
  await page.getByRole("button", { name: "Add Semantic cache" }).click();
  await expect(coach(page)).toHaveText("Semantic cache added");
  await expect(page.locator(".lab-coach p")).toContainText("Remembers past answers.");
});

test("the beginner's guided run plays the fix and ends at 93", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto(SLOW);
  await page.getByRole("button", { name: "Watch a guided run" }).click();
  await expect(page.locator("[data-score]")).toHaveText("93", { timeout: 75_000 });
});

test("on a phone the learner is led from brief to design to results", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(SLOW);
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
  await page.getByRole("button", { name: "Open the design" }).click();
  await expect(node(page, "a")).toBeVisible();
  await expect(page.getByRole("button", { name: "Run simulation" })).toBeInViewport();
  await runSimulation(page);
  await page.getByRole("button", { name: "See the results" }).click();
  await expect(page.locator('[data-target="avg"] [data-value]')).toHaveText("3.7 s");
});
