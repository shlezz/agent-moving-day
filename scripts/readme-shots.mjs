// Takes the screenshots used in the README and the docs, from a running site.
//   npm run build && npx serve out -l 4173 &
//   node scripts/readme-shots.mjs http://localhost:4173
// Everything shown is the invented person from core/__fixtures__.
import { chromium, devices } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const [base = "http://localhost:4173"] = process.argv.slice(2);
const outDir = "docs/screens";
mkdirSync(outDir, { recursive: true });
const fixture = (name) => readFileSync(join("core", "__fixtures__", name), "utf8");
const overlapReply = "DUPLICATE A5 B4\nCONFLICT A2 B2 | home city differs\n";
// Paper grain off: it makes image files several times larger for no visible gain at this size.
const NO_GRAIN = "body::before{display:none!important}";

async function walk(context, name, { width }) {
  const page = await context.newPage();
  const save = async (file) => {
    await page.waitForTimeout(700);
    const png = await page.screenshot();
    await sharp(png).resize({ width, withoutEnlargement: true }).webp({ quality: 86 }).toFile(join(outDir, `${file}${name}.webp`));
  };
  const paste = (testId, text) =>
    page.evaluate(
      ([id, value]) => {
        const el = document.querySelector(`[data-testid="${id}"]`);
        const data = new DataTransfer();
        data.setData("text/plain", value);
        el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
      },
      [testId, text],
    );
  const next = () => page.locator("[data-continue]").click();
  const top = () => page.evaluate(() => window.scrollTo(0, 0));
  const show = (selector, block = "center") =>
    page.evaluate(([sel, where]) => document.querySelector(sel)?.scrollIntoView({ block: where }), [selector, block]);

  await page.goto(base);
  await page.waitForSelector('#flow[data-ready="true"]');
  await page.addStyleTag({ content: NO_GRAIN });
  await save("start");

  await page.locator("#flow [data-primary]").click();
  await page.locator('[data-agent="dot"]').click();
  await page.locator('[data-agent="instinct"]').click();
  await save("where-from");
  await next();

  await paste("export-drop", fixture("clean.md"));
  await show('[data-testid="export-result"]');
  await save("export");
  await next();
  await paste("export-drop", fixture("pair-b.md"));
  await next();

  await top();
  await save("review");
  await page.locator('[data-section="1"] button').first().click();
  await page.locator('[data-section="11"] button').first().click();
  await show('[data-section="11"]', "start");
  await save("skills");
  await next();

  await page.locator('[data-item="A31"] input').click();
  await save("sensitive");
  await next();

  await paste("overlaps-drop", overlapReply);
  await page.locator('[data-side="a"] .btn').click();
  await top();
  await save("overlaps");
  await page.locator('[data-side="a"] .btn').click();
  await next();

  await page.locator('[data-agent="claude"]').click();
  await top();
  await save("where-to");
  await page.getByTestId("download").click().catch(() => {});
  await page.locator("#flow [data-primary]").click();
  await next();

  await page.locator("#flow [data-primary]").click();
  // Copying is asynchronous, so the done state appears a moment later.
  await page.waitForSelector('[data-testid="done"]');
  await show('[data-testid="done"]', "start");
  await page.evaluate(() => window.scrollBy(0, -110));
  await save("finish");
  await page.close();
}

const browser = await chromium.launch();
const permissions = ["clipboard-read", "clipboard-write"];

const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, permissions });
await walk(desktop, "", { width: 1600 });

const dark = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 2,
  colorScheme: "dark",
  permissions,
});
await walk(dark, "-dark", { width: 1600 });

const phone = await browser.newContext({ ...devices["iPhone 14"], permissions });
await walk(phone, "-phone", { width: 780 });

await browser.close();
console.log(`wrote screenshots to ${outDir}`);
