import { expect, test } from "@playwright/test";
import { PROBLEM } from "./paths";

const NAME = "Gayathridevi M on LinkedIn (opens in a new tab)";

for (const path of ["/", PROBLEM]) {
  for (const width of [1440, 1180, 900, 390, 360, 320]) {
    test(`author ribbon sits at the top right: ${path} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const ribbon = page.getByRole("banner").getByRole("link", { name: NAME });
      await expect(ribbon).toBeVisible();
      const box = (await ribbon.boundingBox())!;
      const view = await page.evaluate(() => document.documentElement.clientWidth);
      expect(Math.abs(box.x + box.width - view)).toBeLessThanOrEqual(1);
      expect(box.y).toBeLessThan(20);
      expect(box.height).toBeGreaterThanOrEqual(44);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
}

test("author ribbon opens the LinkedIn profile safely in a new tab, by keyboard too", async ({
  page,
}) => {
  await page.goto("/");
  const ribbon = page.getByRole("link", { name: NAME });
  await expect(ribbon).toHaveAttribute(
    "href",
    "https://www.linkedin.com/in/gayathridevi-manojkumar",
  );
  await expect(ribbon).toHaveAttribute("target", "_blank");
  await expect(ribbon).toHaveAttribute("rel", /noopener/);
  for (let i = 0; i < 5; i++) await page.keyboard.press("Tab");
  await expect(ribbon).toBeFocused();
});
