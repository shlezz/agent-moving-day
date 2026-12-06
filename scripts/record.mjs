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

const scrollTo = (selector, block = "start") =>
  page.evaluate(
    ([sel, where]) => document.querySelector(sel)?.scrollIntoView({ block: where, behavior: "smooth" }),
    [selector, block],
  );

// What an assistant might answer to the overlap prompt for these two exports.
const overlapReply = "DUPLICATE A5 B4\nCONFLICT A2 B2 | home city differs\n";

// Start
await page.goto(base);
await page.waitForSelector('#flow[data-ready="true"]');
// Film grain makes every pixel of every frame different, which a GIF cannot
// compress. The recording is made without it.
await page.addStyleTag({ content: "body::before{display:none!important}" });
await pause(2200);
await page.locator("#flow [data-primary]").click();
await pause(800);

// Where from?
await page.locator('[data-agent="dot"]').click();
await pause(400);
await page.locator('[data-agent="instinct"]').click();
await pause(700);
await next();

// Export, once per assistant
await page.locator("#flow [data-primary]").click();
await pause(1000);
await paste("export-drop", fixture("clean.md"));
await pause(1900);
await next();
await paste("export-drop", fixture("pair-b.md"));
await pause(1500);
await next();

// Review
await pause(900);
await page.locator('[data-item="A2"] input').click();
await pause(600);
await page.locator('[data-item="A2"] input').click();
await pause(500);
await page.getByTestId("toggle-guesses").click();
await pause(1200);
await page.getByTestId("toggle-guesses").click();
await pause(600);
// Skills and workflows: steps grouped under the skill, with its "when" line.
await page.locator('[data-section="1"] button').first().click();
await pause(300);
await page.locator('[data-section="11"] button').first().click();
await scrollTo('[data-section="11"]');
await pause(2600);
await next();

// Sensitive: everything starts off
await pause(800);
await page.locator('[data-item="A31"] input').click();
await pause(1200);
await next();

// Sort out overlaps
await page.locator("#flow [data-primary]").click();
await pause(800);
await paste("overlaps-drop", overlapReply);
await pause(1700);
await page.locator('[data-side="a"] .btn').click();
await pause(1500);
await page.locator('[data-side="a"] .btn').click();
await pause(1300);
await next();

// Where to?
await page.locator('[data-agent="claude"]').click();
await pause(900);
await page.getByTestId("download").click();
await pause(800);
await page.locator("#flow [data-primary]").scrollIntoViewIfNeeded();
await page.locator("#flow [data-primary]").click();
await pause(1100);
await next();

// Confirm and finish
await page.locator("#flow [data-primary]").click();
await pause(700);
await scrollTo('[data-testid="done"]', "center");
await pause(3200);

await context.close();
await browser.close();

const video = join(tmp, readdirSync(tmp).find((f) => f.endsWith(".webm")));
const gif = join(outDir, "demo.gif");
const filters = "fps=8,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle";
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", video, "-vf", filters, gif]);
rmSync(tmp, { recursive: true, force: true });
console.log(`wrote ${gif}`);
