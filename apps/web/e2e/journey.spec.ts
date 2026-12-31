import { expect, test, type Page } from "@playwright/test";
import { coach, node } from "./canvas";
import { kbAdd, kbConnect, kbDisconnect, kbRun, kbSubmit } from "./keyboard";
import { answerLesson } from "./lessons";
import { add, buildRouted, connect, disconnect, runSimulation } from "./sim";

test.use({ reducedMotion: "reduce" });

const NOTES =
  "I measured first, found the part that caused the problem, and changed only that part.";

/** The edits that solve each L1 problem, by mouse and by keyboard. */
type Edits = {
  add: (page: Page, name: string) => Promise<void>;
  connect: (page: Page, from: string, to: string) => Promise<void>;
  disconnect: (page: Page, from: string, to: string) => Promise<void>;
};
const mouse: Edits = { add, connect, disconnect };
const keyboard: Edits = { add: kbAdd, connect: kbConnect, disconnect: kbDisconnect };

const SOLVE: Record<string, { score: string; solve: (page: Page, e: Edits) => Promise<void> }> = {
  "the-bot-that-invents-answers": {
    score: "93",
    solve: async (page, e) => {
      await e.add(page, "Vector DB"); // n1
      await e.connect(page, "a", "n1");
    },
  },
  "the-bill-that-doubled": {
    score: "97",
    solve: async (page, e) => {
      await e.add(page, "Semantic cache"); // n1
      await e.add(page, "Model router"); // n2
      await e.add(page, "LLM (small)"); // n3
      await e.connect(page, "a", "n1");
      await e.connect(page, "n1", "n2");
      await e.connect(page, "n2", "n3");
      await e.connect(page, "n2", "l1");
      await e.disconnect(page, "App server", "LLM, large model");
    },
  },
  "it-broke-on-launch-day": {
    score: "94",
    solve: async (page, e) => {
      await e.add(page, "Load balancer"); // n1
      await e.connect(page, "c", "n1");
      await e.connect(page, "n1", "a");
      await e.disconnect(page, "Users", "App server");
    },
  },
};

async function submit(page: Page) {
  await page.locator(".lab-results-submit").click();
  await page.getByLabel("Your design notes").fill(NOTES);
  await page.getByRole("button", { name: "Send to reviewer" }).click();
}

for (const [id, { score, solve }] of Object.entries(SOLVE)) {
  test(`${id}: solved with the keyboard only, score ${score}`, async ({ page }) => {
    await page.goto(`/problems/${id}`);
    await expect(node(page, "a")).toBeVisible();
    await solve(page, keyboard);
    await kbRun(page);
    await expect(coach(page)).toHaveText(/^All (three|four) targets met$/);
    await kbSubmit(page, NOTES);
    await expect(page.locator("[data-score]")).toHaveText(score);
  });
}

test("the whole path, from lesson 1 to the last problem, using only the Next buttons", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const nextLink = (kind: string) => page.getByRole("link", { name: `Next ${kind} →` });
  const lesson = async (id: string, then: string) => {
    await expect(page).toHaveURL(`/lessons/${id}`);
    await answerLesson(page, id);
    await nextLink(then).click();
  };
  const solveNext = async (id: string, then: string) => {
    await expect(page).toHaveURL(`/problems/${id}`);
    await expect(node(page, "a")).toBeVisible();
    await SOLVE[id]!.solve(page, mouse);
    await runSimulation(page);
    await submit(page);
    await expect(page.locator("[data-score]")).toHaveText(SOLVE[id]!.score);
    await nextLink(then).click();
  };

  await page.goto("/");
  await page.getByRole("link", { name: "Start learning" }).click();
  await lesson("how-a-question-travels", "lesson");
  await lesson("where-the-time-goes", "problem");
  await expect(page).toHaveURL("/problems/why-is-my-ai-feature-slow");
  await connect(page, "a", "k");
  await connect(page, "k", "l1");
  await disconnect(page, "App server", "LLM, large model");
  await page.getByRole("button", { name: "Large model, switch to small" }).click();
  await runSimulation(page);
  await submit(page);
  await nextLink("lesson").click();
  await lesson("why-ai-makes-things-up", "problem");
  await solveNext("the-bot-that-invents-answers", "lesson");
  await lesson("what-each-answer-costs", "problem");
  await solveNext("the-bill-that-doubled", "lesson");
  await lesson("when-everyone-arrives-at-once", "problem");
  await solveNext("it-broke-on-launch-day", "problem");

  await expect(page).toHaveURL("/problems/returns-policy-bot");
  await buildRouted(page);
  await runSimulation(page);
  await submit(page);
  await expect(
    page.getByText(/finished everything available|passed everything available/),
  ).toBeVisible();
  await page.goto("/");
  await expect(page.locator("#path .home-badge.is-good")).toHaveCount(10);
});
