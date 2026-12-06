// Walks the whole flow against a running site and saves a screenshot of each
// screen. Usage: node scripts/screens.mjs [baseUrl] [outDir] [--he] [--dark] [--mobile]
import { chromium, devices } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const [base = "http://localhost:4173", outDir = "docs/screens"] = args.filter((a) => !a.startsWith("--"));
const he = flags.has("--he");
const dark = flags.has("--dark");
const mobile = flags.has("--mobile");
// Paper grain off: for images that have to stay small, such as the README's.
const noGrain = flags.has("--no-grain");
const suffix = `${he ? "-he" : ""}${dark ? "-dark" : ""}${mobile ? "-mobile" : ""}`;

mkdirSync(outDir, { recursive: true });
const fixture = (name) => readFileSync(join("core", "__fixtures__", name), "utf8");

const browser = await chromium.launch();
const context = await browser.newContext({
  ...(mobile ? devices["iPhone 14"] : { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 }),
  colorScheme: dark ? "dark" : "light",
  permissions: ["clipboard-read", "clipboard-write"],
});
const page = await context.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));

let n = 0;
const shot = async (name, full = false) => {
  await page.waitForTimeout(650);
  await page.screenshot({ path: join(outDir, `${String(++n).padStart(2, "0")}-${name}${suffix}.png`), fullPage: full });
};
const paste = async (testId, text) => {
  const box = page.getByTestId(testId);
  await box.focus();
  await page.evaluate(
    ([id, value]) => {
      const el = document.querySelector(`[data-testid="${id}"]`);
      const data = new DataTransfer();
      data.setData("text/plain", value);
      el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    },
    [testId, text],
  );
};
const next = () => page.locator("[data-continue]").click();

await page.goto(base + (he ? "/he/" : "/"));
await page.waitForSelector('#flow[data-ready="true"]');
if (noGrain) await page.addStyleTag({ content: "body::before{display:none!important}" });
await shot("start");

await page.locator("#flow [data-primary]").click();
await page.locator('[data-agent="dot"]').click();
await page.locator('[data-agent="instinct"]').click();
await shot("from");
await next();

await shot("export-empty");
await paste("export-drop", fixture("pair-a.md"));
await shot("export-found");
await next();
await paste("export-drop", fixture("noisy-v1.md"));
await shot("export-unparsed", true);
await page.getByText(/Start this export again|להתחיל את הייצוא הזה מחדש/).click();
await paste("export-drop", fixture("pair-b.md"));
await next();

await shot("review");
await page.locator('[data-section="4"] button').first().click();
await page.locator('[data-section="5"] button').first().click();
await shot("review-open", true);
await next();

await shot("sensitive");
await next();

await shot("overlaps");
await paste("overlaps-drop", fixture("pair-reconcile-reply.txt"));
await shot("overlaps-card");
await page.locator('[data-side="a"] .btn').click();
await page.locator('[data-side="a"] .btn').click();
await page.locator('[data-side="b"] .btn').click();
await shot("overlaps-done");
await next();

await page.locator('[data-agent="claude"]').click();
await shot("to", true);
await page.getByTestId("download").click().catch(() => {});
await page.locator("#flow [data-primary]").click();
await next();

await shot("finish");
await page.locator("#flow [data-primary]").click();
await shot("done", true);

await page.getByTestId("open-limits").click();
await shot("limits");

await browser.close();
if (errors.length) {
  console.log("Console errors:\n" + errors.join("\n"));
  process.exitCode = 1;
} else console.log(`ok, ${n} screenshots in ${outDir}`);
