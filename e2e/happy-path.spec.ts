import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { clipboard, fixture, next, onStep, open, paste } from "./helpers";

test("one source, one target: the whole move", async ({ page }) => {
  await open(page);

  // 0. Start
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Take what it knows about you");
  await page.getByRole("button", { name: "Start moving day" }).click();

  // 1. Where from?
  await onStep(page, "from");
  await expect(page.locator("[data-continue]")).toBeDisabled();
  await page.getByRole("button", { name: "Dot", exact: true }).click();
  await next(page);

  // 2. Export
  await onStep(page, "export");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Export from Dot");
  await expect(page.locator("[data-continue]")).toBeDisabled();
  await page.getByRole("button", { name: "Copy prompt" }).click();
  expect(await clipboard(page)).toContain("I'm moving what you know about me to a portable format I own.");

  await paste(page, "export-drop", fixture("clean.md"));
  await expect(page.getByTestId("export-result")).toHaveText("Found 33 items in 10 sections.");
  await next(page);

  // 3. Review
  await onStep(page, "review");
  // 30 items outside Sensitive; the two "maybe someone else's" start off.
  await expect(page.getByTestId("review-count")).toHaveText("28 of 30 items will move.");

  const haifa = page.locator('[data-item="A2"]');
  await expect(haifa.getByRole("textbox")).toHaveValue("I live in Haifa.");
  await haifa.getByRole("checkbox").uncheck();
  await expect(page.getByTestId("review-count")).toHaveText("27 of 30 items will move.");
  await haifa.getByRole("checkbox").check();

  await page.locator('[data-item="A3"]').getByRole("textbox").fill("I work as a design lead.");

  await page.getByTestId("toggle-guesses").click();
  await expect(page.getByTestId("review-count")).toHaveText("20 of 30 items will move.");
  await expect(page.getByTestId("toggle-guesses")).toHaveText("Bring back all guesses");
  await next(page);

  // 4. Sensitive: everything starts off.
  await onStep(page, "sensitive");
  await expect(page.getByTestId("sensitive-count")).toHaveText("0 of 3 sensitive items will move.");
  for (const box of await page.getByRole("checkbox").all()) await expect(box).not.toBeChecked();
  await page.locator('[data-item="A31"]').getByRole("checkbox").check();
  await expect(page.getByTestId("sensitive-count")).toHaveText("1 of 3 sensitive items will move.");
  await next(page);

  // 6. Where to? (No overlaps screen with a single source.)
  await onStep(page, "to");
  await expect(page.locator("[data-continue]")).toBeDisabled();
  await page.getByRole("radio", { name: "Claude", exact: true }).click();
  await expect(page.getByTestId("file-summary")).toHaveText("21 items in 10 sections.");

  const download = page.waitForEvent("download");
  await page.getByTestId("download").click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("my-memory.md");
  const text = readFileSync(await file.path(), "utf8");
  expect(text).toMatch(/^Agent name: Dot\nExport date: \d{4}-\d{2}-\d{2}\n/);
  expect(text).toContain("- [stated] [2026-05] I work as a design lead.");
  expect(text).toContain("- [stated] [2026-04] Mika's birthday is 12 June.");
  expect(text).not.toContain("migraines");
  expect(text).not.toContain("[inferred]");

  await page.getByRole("button", { name: "Copy import prompt" }).click();
  const dryRun = await clipboard(page);
  expect(dryRun).toContain("Do not save anything");
  expect(dryRun).not.toContain("combines several assistants");
  await next(page);

  // 7. Confirm and finish
  await onStep(page, "finish");
  await expect(page.getByTestId("done")).toHaveCount(0);
  await page.getByRole("button", { name: "Copy final prompt" }).click();
  expect(await clipboard(page)).toMatch(/snapshot from\s+\d{4}-\d{2}-\d{2}:/);
  await expect(page.getByTestId("done")).toContainText("Keep my-memory.md somewhere safe.");
  await expect(page.getByTestId("goodbye")).toHaveText(
    "Hope you said a nice goodbye to Dot. And go easy on Claude, it's only day one.",
  );

  await page.getByTestId("start-over").click();
  await onStep(page, "start");
});

test("two sources: merge, overlaps and the import note", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Start moving day" }).click();
  await page.getByRole("button", { name: "Dot", exact: true }).click();
  await page.getByRole("button", { name: "Instinct", exact: true }).click();
  await next(page);

  await expect(page.getByText("Assistant 1 of 2")).toBeVisible();
  await paste(page, "export-drop", fixture("pair-a.md"));
  await expect(page.getByTestId("export-result")).toHaveText("Found 20 items in 10 sections.");
  await next(page);

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Export from Instinct");
  await paste(page, "export-drop", fixture("pair-b.md"));
  await expect(page.getByTestId("export-result")).toHaveText("Found 15 items in 8 sections.");
  await next(page);

  // The one exact duplicate (Google Calendar) is folded without asking.
  await onStep(page, "review");
  await expect(page.getByTestId("review-count")).toHaveText("30 of 32 items will move.");
  await page.locator('[data-section="6"] button').first().click();
  await expect(page.locator('[data-section="6"]').getByText("also in Instinct")).toBeVisible();
  await next(page);

  await onStep(page, "sensitive");
  await next(page);

  // 5. Sort out overlaps
  await onStep(page, "overlaps");
  await page.getByRole("button", { name: "Copy prompt" }).click();
  const prompt = await clipboard(page);
  expect(prompt).toContain("A2 | Profile | I live in Haifa.");
  expect(prompt).toContain("B2 | Profile | I live in Tel Aviv.");
  // Sensitive items are off, so they are not sent anywhere.
  expect(prompt).not.toContain("pension");

  await paste(page, "overlaps-drop", fixture("pair-reconcile-reply.txt"));
  await expect(page.getByTestId("overlaps-result")).toHaveText("Found 2 duplicates and 1 conflict.");
  await expect(page.getByTestId("overlaps-status")).toHaveText("3 left to sort.");

  const card = page.getByTestId("overlap-card");
  // Card 1: the cross-language duplicate.
  await expect(card).toHaveAttribute("data-kind", "duplicate");
  await card.locator('[data-side="a"]').getByRole("button", { name: "Keep this one" }).click();
  // Card 2: the conflict on home town. Stated beats inferred as the suggestion.
  await expect(card).toHaveAttribute("data-kind", "conflict");
  await expect(card).toContainText("What differs: home city differs");
  await expect(card.locator('[data-side="a"]')).toContainText("Suggested, because you said this one yourself.");
  await card.locator('[data-side="a"]').getByRole("button", { name: "Keep this one" }).click();
  // Card 3: keep both.
  await card.getByRole("button", { name: "Keep both" }).click();
  await expect(page.getByTestId("overlaps-status")).toHaveText("All 3 are sorted.");
  await next(page);

  await onStep(page, "to");
  await page.getByRole("radio", { name: "Gemini", exact: true }).click();
  await page.getByRole("button", { name: "See what's in the file" }).click();
  const preview = page.getByTestId("file-preview");
  await expect(preview).toContainText("Agent name: merged (Dot, Instinct)");
  await expect(preview).toContainText("I live in Haifa.");
  await expect(preview).not.toContainText("I live in Tel Aviv.");
  await expect(preview).not.toContainText("אני צמחונית.");

  // One pair was kept as both, so the new assistant is told to ask.
  await page.getByRole("button", { name: "Copy import prompt" }).click();
  expect(await clipboard(page)).toContain("show me both and ask");
});
