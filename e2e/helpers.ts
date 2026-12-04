import { expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const fixture = (name: string) =>
  readFileSync(join(__dirname, "..", "core", "__fixtures__", name), "utf8");

/** Open the app and wait until it has read its saved state. */
export async function open(page: Page, path = "/") {
  await page.goto(path);
  await expect(page.locator('#flow[data-ready="true"]')).toBeVisible();
}

/** Paste text into a drop zone the way a person would: with a paste event. */
export async function paste(page: Page, testId: string, text: string) {
  await page.getByTestId(testId).focus();
  await page.evaluate(
    ([id, value]) => {
      const el = document.querySelector(`[data-testid="${id}"]`)!;
      const data = new DataTransfer();
      data.setData("text/plain", value);
      el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    },
    [testId, text] as const,
  );
}

export const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

export const next = (page: Page) => page.locator("[data-continue]").click();

export const onStep = (page: Page, step: string) =>
  expect(page.locator(`#flow[data-step="${step}"]`)).toBeVisible();
