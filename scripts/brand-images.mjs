// Renders the share image and the touch icon from the live Start screen and
// the SVG icon, so they always match the real design.
//   npm run build && npx serve out -l 4173 &
//   node scripts/brand-images.mjs http://localhost:4173
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";

const [base = "http://localhost:4173"] = process.argv.slice(2);
const browser = await chromium.launch();

// 1200 x 630 share image: the Start screen itself, without the footer.
const og = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, colorScheme: "light" });
await og.goto(base);
await og.waitForSelector('#flow[data-ready="true"]');
await og.addStyleTag({ content: "footer,[role=progressbar],header a,header button{display:none!important} #flow>div{padding-bottom:6vh!important}" });
await og.waitForTimeout(400);
await og.screenshot({ path: "public/og.png" });

// 180 x 180 touch icon from the SVG.
const icon = await browser.newPage({ viewport: { width: 180, height: 180 }, deviceScaleFactor: 1 });
const svg = readFileSync("app/icon.svg", "utf8").replace('rx="14"', 'rx="0"');
await icon.setContent(`<body style="margin:0">${svg.replace("<svg ", '<svg width="180" height="180" ')}</body>`);
await icon.screenshot({ path: "app/apple-icon.png" });

await browser.close();
console.log("wrote public/og.png and app/apple-icon.png");
