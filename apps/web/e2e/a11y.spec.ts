import AxeBuilder from "@axe-core/playwright";
import { openDesignTab } from "./canvas";
import { PROBLEM } from "./paths";
import { expect, test } from "@playwright/test";

const PAGES = [
  "/",
  PROBLEM,
  "/problems/why-is-my-ai-feature-slow",
  "/lessons/how-a-question-travels",
  "/lessons/where-the-time-goes",
  "/lessons/why-ai-makes-things-up",
];

for (const scheme of ["light", "dark"] as const) {
  for (const path of PAGES) {
    test(`no serious accessibility issues: ${path}, ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(path);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const serious = results.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      );
      expect(serious.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
}

for (const scheme of ["light", "dark"] as const) {
  for (const width of [1440, 390]) {
    test(`no serious accessibility issues: ${scheme}, ${width}px`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width, height: 900 });
      await page.goto(PROBLEM);
      await openDesignTab(page);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const serious = results.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      );
      expect(serious.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
}
