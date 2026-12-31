import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { tabTo } from "./keyboard";

const LESSON = "/lessons/how-a-question-travels";
test.use({ reducedMotion: "reduce" });

const STEPS = [
  "Maya types a question",
  "The app server builds the prompt",
  "The AI model writes the answer",
  "The app server passes the answer back",
];
const step = (page: Page, name: string) => page.getByRole("button", { name: new RegExp(name) });

test("follow the question: times come from the simulation's own numbers", async ({ page }) => {
  await page.goto(LESSON);
  await page.getByRole("button", { name: "Send the question" }).click();
  const panel = page.locator(".journey-panel");
  await expect(panel).toContainText("Maya asks");
  const next = page.getByRole("button", { name: "Next stop" });
  await next.click();
  await expect(panel).toContainText("Time so far: less than 0.1 s");
  await next.click();
  await expect(panel).toContainText("Time so far: 3.7 s (3.6 s here)");
  await next.click();
  await next.click();
  await expect(page.getByRole("heading", { name: "Where the 3.7 s went" })).toBeVisible();
  await expect(next).toHaveCount(0);
});

test("a wrong answer explains itself and can be retried; the lesson then counts as done", async ({
  page,
}) => {
  await page.goto(LESSON);
  await step(page, STEPS[2]!).click();
  await expect(page.getByText(/✕ Not yet\. Something has to happen before/)).toBeVisible();
  for (const s of STEPS) await step(page, s).click();
  await expect(page.getByText("✓ That is the whole trip, in order.")).toBeVisible();

  await page.getByLabel("The app server", { exact: true }).check();
  await expect(page.getByText(/✕ Not quite\. It needs only a fraction/)).toBeVisible();
  await expect(page.getByRole("link", { name: /^Next/ })).toHaveCount(0);
  await page.getByLabel("The AI model", { exact: true }).check();
  await page.getByLabel("To keep the secret key safe and prepare the prompt").check();
  await expect(page.getByRole("heading", { name: "✓ Lesson complete" })).toBeVisible();
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  await page.goto("/");
  await expect(page.getByRole("link", { name: /How a question travels/ })).toContainText("✓ Done");
});

test("the whole lesson works with the keyboard only", async ({ page }) => {
  await page.goto(LESSON);
  await tabTo(page, page.getByRole("button", { name: "Send the question" }));
  for (let i = 0; i < 5; i++) await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Where the 3.7 s went" })).toBeVisible();
  for (const s of STEPS) {
    await tabTo(page, step(page, s));
    await page.keyboard.press("Enter");
  }
  await tabTo(page, page.getByLabel("The app server", { exact: true }));
  await page.keyboard.press("ArrowDown");
  await tabTo(page, page.getByLabel("It makes the answer arrive sooner"));
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await tabTo(page, page.getByRole("link", { name: "Next lesson →" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/lessons/where-the-time-goes");
});

for (const width of [900, 390, 320]) {
  test(`fits a ${width}px screen without sideways scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(LESSON);
    const send = page.getByRole("button", { name: "Send the question" });
    await send.click();
    const before = (await page.getByRole("button", { name: "Next stop" }).boundingBox())!.y;
    for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "Next stop" }).click();
    const after = (await page.getByRole("button", { name: "Next stop" }).boundingBox())!.y;
    if (width > 320) expect(Math.abs(after - before)).toBeLessThanOrEqual(1);
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(over).toBeLessThanOrEqual(0);
  });
}

test("try a change: each choice adds its result, and the point appears at the end", async ({
  page,
}) => {
  await page.goto("/lessons/where-the-time-goes");
  const bars = page.locator(".compare-bars b");
  await expect(bars).toHaveText(["3.7 s"]);
  await page.getByRole("button", { name: "Use a smaller model" }).click();
  await expect(bars).toHaveText(["3.7 s", "1.2 s"]);
  await expect(page.locator(".compare-text")).toContainText("Much better.");
  await expect(page.locator(".lesson-point")).toHaveCount(0);
  await page.getByRole("button", { name: "Add more app servers" }).click();
  await expect(page.locator(".compare-text")).toContainText("No real change.");
  await page.getByRole("button", { name: "Save repeated answers" }).click();
  await expect(bars).toHaveText(["3.7 s", "3.7 s", "2.4 s", "1.2 s"]);
  await expect(page.locator(".lesson-point")).toBeVisible();
});

test("same question, two answers: only the one with the page is right", async ({ page }) => {
  await page.goto("/lessons/why-ai-makes-things-up");
  await page.getByRole("button", { name: "Only the question" }).click();
  await expect(page.locator(".answers-panel")).toContainText("✕ Invented.");
  await page.getByRole("button", { name: "The question and the right page" }).click();
  await expect(page.locator(".answers-panel")).toContainText("✓ From the handbook.");
  await expect(page.getByText("The model did not get smarter.")).toBeVisible();
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});

for (const id of [
  "where-the-time-goes",
  "why-ai-makes-things-up",
  "what-each-answer-costs",
  "when-everyone-arrives-at-once",
]) {
  test(`${id}: every button works on a small phone without sideways scrolling`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(`/lessons/${id}`);
    for (const b of await page.locator(".compare-options button").all()) await b.click();
    await expect(page.locator(".lesson-point")).toBeVisible();
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(over).toBeLessThanOrEqual(0);
  });
}
