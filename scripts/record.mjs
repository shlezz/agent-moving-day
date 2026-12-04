// Records the short demo used in the README. Usage:
//   npm run build && npx serve out -l 4173 &
//   node scripts/record.mjs http://localhost:4173 docs
// Needs ffmpeg on the PATH to turn the recording into a GIF.
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const [base = "http://localhost:4173", outDir = "docs"] = process.argv.slice(2);
const tmp = join(outDir, ".recording");
mkdirSync(tmp, { recursive: true });
const fixture = (name) => readFileSync(join("core", "__fixtures__", name), "utf8");
const size = { width: 1120, height: 760 };

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: size,
  recordVideo: { dir: tmp, size },
  permissions: ["clipboard-read", "clipboard-write"],
});
const page = await context.newPage();
const pause = (ms = 1100) => page.waitForTimeout(ms);
const paste = (testId, text) =>
  page.evaluate(
    ([id, value]) => {
      const el = document.querySelector(`[data-testid="${id}"]`);
      el.scrollIntoView({ block: "center", behavior: "smooth" });
      const data = new DataTransfer();
      data.setData("text/plain", value);
      el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    },
    [testId, text],
  );
const next = async () => {
  await page.locator("[data-continue]").click();
  await pause(900);
};

await page.goto(base);
await page.waitForSelector('#flow[data-ready="true"]');
await pause(1600);
await page.locator("#flow [data-primary]").click();
await pause(800);
await page.locator('[data-agent="dot"]').click();
await pause(400);
await page.locator('[data-agent="instinct"]').click();
await pause(700);
await next();

await page.locator("#flow [data-primary]").click();
await pause(1000);
await paste("export-drop", fixture("pair-a.md"));
await pause(1800);
await next();
await paste("export-drop", fixture("pair-b.md"));
await pause(1500);
await next();

await pause(900);
await page.locator('[data-item="A2"] input').click();
await pause(600);
await page.locator('[data-item="A2"] input').click();
await pause(500);
await page.getByTestId("toggle-guesses").click();
await pause(1300);
await page.getByTestId("toggle-guesses").click();
await pause(700);
await next();

await pause(700);
await page.locator('[data-item="A19"] input').click();
await pause(1100);
await next();

await page.locator("#flow [data-primary]").click();
await pause(800);
await paste("overlaps-drop", fixture("pair-reconcile-reply.txt"));
await pause(1700);
await page.locator('[data-side="a"] .btn').click();
await pause(1500);
await page.locator('[data-side="a"] .btn').click();
await pause(1300);
await page.locator('[data-side="b"] .btn').click();
await pause(1200);
await next();

await page.locator('[data-agent="claude"]').click();
await pause(900);
await page.getByTestId("download").click();
await pause(800);
await page.locator("#flow [data-primary]").scrollIntoViewIfNeeded();
await page.locator("#flow [data-primary]").click();
await pause(1100);
await next();

await page.locator("#flow [data-primary]").click();
await pause(2600);

await context.close();
await browser.close();

const video = join(tmp, readdirSync(tmp).find((f) => f.endsWith(".webm")));
const gif = join(outDir, "demo.gif");
const filters = "fps=8,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle";
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", video, "-vf", filters, gif]);
rmSync(tmp, { recursive: true, force: true });
console.log(`wrote ${gif}`);
