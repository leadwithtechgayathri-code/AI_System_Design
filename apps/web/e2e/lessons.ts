import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";

type Check = { question: string; options: { text: string; correct?: boolean }[] }[];

/** Answers a lesson's quick check correctly, reading the answers from its content file. */
export async function answerLesson(page: Page, id: string) {
  const file = new URL(`../../../content/lessons/${id}.json`, import.meta.url);
  const { check } = JSON.parse(readFileSync(file, "utf8")) as { check: Check };
  for (const [i, q] of check.entries()) {
    const right = q.options.find((o) => o.correct)!.text;
    await page.locator(".check-question").nth(i).getByLabel(right, { exact: true }).check();
  }
  await expect(page.getByRole("heading", { name: "✓ Lesson complete" })).toBeVisible();
}
