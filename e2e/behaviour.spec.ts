import { expect, test } from "@playwright/test";
import { clipboard, fixture, next, onStep, open, paste } from "./helpers";

async function toExport(page: import("@playwright/test").Page, agent = "Dot") {
  await open(page);
  await page.getByRole("button", { name: "Start moving day" }).click();
  await page.getByRole("button", { name: agent, exact: true }).click();
  await next(page);
  await onStep(page, "export");
}

test("state survives a refresh, and delete wipes it", async ({ page }) => {
  await toExport(page);
  await paste(page, "export-drop", fixture("clean.md"));
  await next(page);
  await page.locator('[data-item="A2"]').getByRole("checkbox").uncheck();
  await expect(page.getByTestId("review-count")).toHaveText("30 of 33 items will move.");
  // Let the write to IndexedDB land before reloading.
  await page.waitForTimeout(300);

  await page.reload();
  await expect(page.locator('#flow[data-ready="true"]')).toBeVisible();
  await onStep(page, "review");
  await expect(page.getByTestId("review-count")).toHaveText("30 of 33 items will move.");

  await page.getByTestId("delete-all").click();
  await page.getByTestId("confirm-delete").click();
  await onStep(page, "start");
  await expect(page.getByText("Deleted. Nothing is stored in this browser.")).toBeVisible();

  const stored = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const request = indexedDB.open("keyval-store");
        request.onsuccess = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains("keyval")) return resolve(0);
          const count = db.transaction("keyval").objectStore("keyval").count();
          count.onsuccess = () => resolve(count.result);
        };
        request.onerror = () => resolve(0);
      }),
  );
  expect(stored).toBe(0);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);

  await page.reload();
  await expect(page.locator('#flow[data-ready="true"]')).toBeVisible();
  await onStep(page, "start");
});

test("unreadable lines are reported as help, with a fix-up prompt", async ({ page }) => {
  await toExport(page, "Instinct");
  await paste(page, "export-drop", fixture("noisy-v1.md"));
  await expect(page.getByTestId("export-result")).toHaveText("Found 136 items in 11 sections.");
  await expect(page.getByText("2 lines didn't look like memory items, so they were left out.")).toBeVisible();

  await page.getByTestId("copy-fixup").click();
  const fixup = await clipboard(page);
  expect(fixup).toContain("> These came up once. I am listing them in case they matter.");
  expect(fixup).toContain("Rewrite only these");

  await paste(
    page,
    "export-add",
    "```\n## 2. Interests and personal preferences\n- [inferred] I sometimes ask one-off questions.\n```",
  );
  await expect(page.getByText("Added 1 item. 137 in total.")).toBeVisible();
  await expect(page.getByTestId("export-result")).toHaveText("Found 137 items in 11 sections.");
  await expect(page.getByText("look like memory items")).toHaveCount(0);
});

test("a paste that is not an export gets a helpful answer and keeps the text", async ({ page }) => {
  await toExport(page);
  await paste(page, "export-drop", "Sorry, I can't share my memory.");
  await expect(page.getByText("That doesn't look like an export yet.")).toBeVisible();
  await expect(page.getByTestId("export-drop")).toHaveValue("Sorry, I can't share my memory.");
  await expect(page.locator("[data-continue]")).toBeDisabled();
});

test("a dropped .md file is read", async ({ page }) => {
  await toExport(page);
  await page.locator('input[type="file"]').setInputFiles({
    name: "memory-export.md",
    mimeType: "text/markdown",
    buffer: Buffer.from(fixture("hebrew-mixed.md")),
  });
  await expect(page.getByTestId("export-result")).toHaveText("Found 10 items in 5 sections.");
  await next(page);
  const item = page.locator('[data-item="A1"]').getByRole("textbox");
  await expect(item).toHaveValue("אני גרה בחיפה.");
  await expect(item).toHaveAttribute("dir", "auto");
});

test("keyboard: Enter advances, Escape goes back", async ({ page, isMobile }) => {
  test.skip(isMobile, "hardware keyboard only");
  await open(page);
  await page.keyboard.press("Enter");
  await onStep(page, "from");
  await page.keyboard.press("Escape");
  await onStep(page, "start");
});

test("the browser Back button moves through the flow", async ({ page }) => {
  await toExport(page);
  await expect(page).toHaveURL(/#export-1$/);
  await page.goBack();
  await onStep(page, "from");
  await page.goBack();
  await onStep(page, "start");
  await page.goForward();
  await onStep(page, "from");
});

test("the step indicator names the step and goes back to finished ones", async ({ page, isMobile }) => {
  await toExport(page);
  const stepper = page.getByTestId("stepper");
  await expect(stepper).toContainText("Export");
  if (isMobile) {
    await expect(stepper).toContainText("Step 2 of 6");
    return;
  }
  await expect(stepper.locator('[aria-current="step"]')).toHaveText("2Export");
  await expect(stepper.locator('[data-step-state="todo"]')).toHaveCount(4);
  // A finished step is a button. A step still ahead is not.
  await expect(stepper.getByRole("button", { name: "Review" })).toHaveCount(0);
  await stepper.getByRole("button", { name: "Where from" }).click();
  await onStep(page, "from");
  await expect(stepper.locator('[aria-current="step"]')).toHaveText("1Where from");
});

test("Start over at the top asks first, then clears the move", async ({ page }) => {
  await open(page);
  // Nothing to start over from on the first screen.
  await expect(page.getByTestId("start-over-top")).toHaveCount(0);
  await expect(page.getByTestId("stepper")).toHaveCount(0);

  await page.getByRole("button", { name: "Start moving day" }).click();
  await page.getByRole("button", { name: "Dot", exact: true }).click();
  await next(page);
  await paste(page, "export-drop", fixture("clean.md"));
  await next(page);
  await onStep(page, "review");

  await page.getByTestId("start-over-top").click();
  await expect(page.getByRole("dialog")).toContainText("Start over?");
  await page.getByRole("button", { name: "Cancel" }).click();
  await onStep(page, "review");

  await page.getByTestId("start-over-top").click();
  await page.getByTestId("confirm-restart").click();
  await onStep(page, "start");

  // The old move is gone: nothing is selected any more.
  await page.getByRole("button", { name: "Start moving day" }).click();
  await expect(page.getByRole("button", { name: "Dot", exact: true })).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("[data-continue]")).toBeDisabled();
});

test("a custom assistant name is used throughout", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Start moving day" }).click();
  await page.getByRole("button", { name: "Other", exact: true }).click();
  await expect(page.locator("[data-continue]")).toBeDisabled();
  await page.getByLabel("What is it called?").fill("Pebble");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Export from Pebble");
  await paste(page, "export-drop", fixture("untagged.md"));
  await next(page);
  await expect(page.locator('[data-item="A1"]')).toContainText("no label");
  await expect(page.locator('[data-item="A1"]')).toContainText("Pebble");
});

test("Hebrew interface at /he/: right-to-left, translated, same flow", async ({ page }) => {
  await open(page, "/he/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "he");
  await page.getByRole("button", { name: "מתחילים את יום המעבר" }).click();
  await page.getByRole("button", { name: "Dot", exact: true }).click();
  await next(page);
  await paste(page, "export-drop", fixture("clean.md"));
  await expect(page.getByTestId("export-result")).toHaveText("נמצאו 36 פריטים ב-11 קטגוריות.");
  // The prompt itself stays in English, left to right.
  await expect(page.locator(".prompt").first()).toHaveAttribute("dir", "ltr");

  // The same move is there when the English address is opened.
  await page.waitForTimeout(300);
  await open(page, "/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await onStep(page, "export");
  await expect(page.getByTestId("export-result")).toHaveText("Found 36 items in 11 sections.");
});

test("dark theme can be chosen and is remembered", async ({ page }) => {
  await open(page);
  const paper = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  const light = await paper();
  await page.getByTestId("theme-toggle").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await paper()).not.toBe(light);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("nothing leaves the browser", async ({ page, baseURL }) => {
  const outside: string[] = [];
  page.on("request", (request) => {
    const url = request.url();
    if (!url.startsWith(baseURL!) && !url.startsWith("data:") && !url.startsWith("blob:")) outside.push(url);
  });

  await toExport(page);
  await paste(page, "export-drop", fixture("clean.md"));
  await next(page);
  await next(page);
  await next(page);
  await page.getByRole("radio", { name: "Claude", exact: true }).click();
  await next(page);
  await onStep(page, "finish");

  expect(outside).toEqual([]);
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  expect(csp).toContain("connect-src 'self'");
  expect(csp).toContain("form-action 'none'");
});
