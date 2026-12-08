// Makes the short vertical video (1080 x 1920) in docs/video/.
//
//   npm run build
//   node scripts/video.mjs
//
// It serves the built site, opens video/stage.html (which plays the whole
// film in real time with the real app inside a phone frame), records every
// frame the browser paints, synthesises the sound effects, and writes an MP4.
// Needs ffmpeg on the PATH. Everything shown is the invented person from
// core/__fixtures__.
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize } from "node:path";

const OUT_DIR = "docs/video";
const OUT_FILE = join(OUT_DIR, "agent-moving-day-short.mp4");
const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;

if (!existsSync("out/index.html")) {
  console.error("No build found. Run `npm run build` first.");
  process.exit(1);
}

/* ------------------------------------------------------------------ server */

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

// The built site, plus the stage and the fixtures under two extra paths.
const MOUNTS = [
  ["/__video/", "video"],
  ["/__fixtures/", "core/__fixtures__"],
  ["/", "out"],
];

const server = http.createServer((request, response) => {
  const url = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  const [prefix, root] = MOUNTS.find(([p]) => url.startsWith(p));
  let file = normalize(join(root, url.slice(prefix.length)));
  if (!file.startsWith(root)) {
    response.writeHead(403).end();
    return;
  }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (!existsSync(file)) {
    response.writeHead(404).end("Not found");
    return;
  }
  response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(response);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;

/* ----------------------------------------------------------------- capture */

const work = mkdtempSync(join(tmpdir(), "amd-video-"));
const framesDir = join(work, "frames");
mkdirSync(framesDir);

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
const page = await context.newPage();
const problems = [];
page.on("pageerror", (error) => problems.push(String(error)));

await page.goto(`${base}/__video/stage.html`);
await page.waitForFunction(() => window.__ready || window.__error, null, { timeout: 60_000 });
const setupError = await page.evaluate(() => window.__error);
if (setupError) throw new Error(setupError);

// Ask the browser for every frame it paints, with the time it was painted.
const cdp = await context.newCDPSession(page);
const frames = [];
cdp.on("Page.screencastFrame", (frame) => {
  const file = join(framesDir, `f${String(frames.length).padStart(6, "0")}.jpg`);
  writeFileSync(file, Buffer.from(frame.data, "base64"));
  frames.push({ t: frame.metadata.timestamp, file });
  cdp.send("Page.screencastFrameAck", { sessionId: frame.sessionId }).catch(() => {});
});
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 93, maxWidth: WIDTH, maxHeight: HEIGHT, everyNthFrame: 1 });

const { t0, t1, cues, drift } = await page.evaluate(() => window.__startShow());
if (drift > 0) throw new Error(`The frame around the phone moved by ${drift}px during the take. Nothing was written.`);
await page.waitForTimeout(200);
await cdp.send("Page.stopScreencast");
await browser.close();
server.close();
if (problems.length) throw new Error(`The stage reported errors:\n${problems.join("\n")}`);

const duration = t1 - t0;
const used = frames.filter((f) => f.t >= t0 - 0.02 && f.t <= t1);
console.log(`captured ${used.length} frames over ${duration.toFixed(1)}s (${(used.length / duration).toFixed(0)} per second)`);

/* ------------------------------------------------------------------- video */

// Each frame is shown until the next one was painted.
const list = [];
used.forEach((frame, i) => {
  const until = i + 1 < used.length ? used[i + 1].t : t1;
  list.push(`file '${frame.file}'`, `duration ${Math.max(0.001, until - frame.t).toFixed(4)}`);
});
list.push(`file '${used.at(-1).file}'`);
writeFileSync(join(work, "frames.txt"), list.join("\n"));

const silent = join(work, "silent.mp4");
execFileSync("ffmpeg", [
  "-y", "-loglevel", "error",
  "-f", "concat", "-safe", "0", "-i", join(work, "frames.txt"),
  "-vf", `fps=${FPS},scale=${WIDTH}:${HEIGHT}:flags=lanczos,format=yuv420p`,
  "-c:v", "libx264", "-preset", "slow", "-crf", "17",
  silent,
]);

/* ------------------------------------------------------------------- sound */

// Small synthesised sounds, one per kind of moment. No samples, no music:
// a platform sound can be added on top when posting.
const SOUNDS = {
  send: "aevalsrc=0.5*sin(2*PI*(620+900*t)*t)*exp(-28*t):d=0.16",
  recv: "aevalsrc=0.45*sin(2*PI*(540-160*t)*t)*exp(-24*t):d=0.18",
  type: "aevalsrc=0.16*sin(2*PI*880*t)*exp(-55*mod(t\\,0.13))*lt(t\\,0.4):d=0.42",
  tap: "aevalsrc=0.28*sin(2*PI*1500*t)*exp(-110*t):d=0.06",
  stamp: "aevalsrc=0.95*sin(2*PI*(95-40*t)*t)*exp(-9*t)+0.22*sin(2*PI*190*t)*exp(-30*t):d=0.5",
  whoosh: "anoisesrc=d=0.28:c=pink:a=0.45,highpass=f=900,lowpass=f=5200,afade=t=in:d=0.1,afade=t=out:st=0.1:d=0.18",
  chime: "aevalsrc=0.3*sin(2*PI*1046.5*t)*exp(-7*t)+0.26*sin(2*PI*1318.5*t)*exp(-7*max(t-0.09\\,0))*gte(t\\,0.09):d=0.7",
};

const audible = cues.filter((c) => SOUNDS[c.type] && c.t >= t0 && c.t <= t1);
const inputs = [];
const chains = [];
audible.forEach((c, i) => {
  inputs.push("-f", "lavfi", "-i", SOUNDS[c.type]);
  const delay = Math.max(0, Math.round((c.t - t0) * 1000));
  chains.push(`[${i}:a]aformat=sample_rates=44100:channel_layouts=stereo,adelay=${delay}|${delay}[s${i}]`);
});
const mix = `${audible.map((_, i) => `[s${i}]`).join("")}amix=inputs=${audible.length}:normalize=0,apad,atrim=0:${duration.toFixed(3)},alimiter=limit=0.9[out]`;
const sound = join(work, "sound.wav");
execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...inputs, "-filter_complex", [...chains, mix].join(";"), "-map", "[out]", sound]);

/* --------------------------------------------------------------------- mux */

mkdirSync(OUT_DIR, { recursive: true });
execFileSync("ffmpeg", [
  "-y", "-loglevel", "error",
  "-i", silent, "-i", sound,
  "-c:v", "copy", "-c:a", "aac", "-b:a", "160k",
  "-movflags", "+faststart", "-shortest",
  OUT_FILE,
]);
rmSync(work, { recursive: true, force: true });

const megabytes = (statSync(OUT_FILE).size / 1_048_576).toFixed(1);
console.log(`wrote ${OUT_FILE} (${duration.toFixed(1)}s, ${megabytes} MB, ${audible.length} sounds)`);
