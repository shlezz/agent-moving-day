import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fixture, next, onStep, open, paste } from "./helpers";

async function check(page: Page, label: string) {
  // Let entrance animations finish so colours are measured at rest.
  await page.waitForTimeout(600);
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const summary = results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(" | ")})`);
  expect(summary, `accessibility problems on "${label}"`).toEqual([]);
}

for (const scheme of ["light", "dark"] as const) {
  for (const path of ["/", "/he/"]) {
    test(`every screen passes WCAG AA checks (${scheme}, ${path})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await open(page, path);
      await check(page, "start");

      await page.locator("#flow [data-primary]").click();
      await check(page, "from, nothing picked");
      await page.locator('[data-agent="dot"]').click();
      await page.locator('[data-agent="instinct"]').click();
      await page.locator('[data-agent="other"]').click();
      await check(page, "from, with a custom name field");
      await page.locator('[data-agent="other"]').click();
      await next(page);

      await check(page, "export, empty");
      await paste(page, "export-drop", fixture("noisy-v1.md"));
      await check(page, "export, with unreadable lines");
      await page.getByTestId("copy-fixup").click();
      await check(page, "export, follow-up");
      await next(page);
      await paste(page, "export-drop", fixture("pair-b.md"));
      await next(page);

      await onStep(page, "review");
      await page.locator('[data-section="4"] button').first().click();
      await page.getByTestId("toggle-guesses").click();
      await check(page, "review");
      await next(page);

      await check(page, "sensitive, all off");
      await page.getByTestId("toggle-sensitive").click().catch(() => {});
      await check(page, "sensitive, all on");
      await next(page);

      await check(page, "overlaps, prompt");
      await paste(page, "overlaps-drop", "DUPLICATE A1 B1\nCONFLICT A2 B2 | differs");
      await check(page, "overlaps, card");
      await page.locator('[data-side="a"] .btn').click();
      await check(page, "overlaps, after a choice");
      await next(page);

      await page.locator('[data-agent="claude"]').click();
      await page.locator('button[aria-expanded="false"]', { hasText: /file|קובץ/ }).first().click();
      await check(page, "where to");
      await next(page);

      await check(page, "finish");
      await page.locator("#flow [data-primary]").click();
      await check(page, "done");

      await page.getByTestId("open-limits").click();
      await check(page, "limits dialog");
      await page.keyboard.press("Escape");
      await page.getByTestId("delete-all").click();
      await check(page, "delete dialog");
    });
  }
}
