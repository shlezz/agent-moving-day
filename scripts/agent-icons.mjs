// Builds the small round icon tiles in public/agents/ from the products' own
// icons in design/agent-icons/. See the README in that folder for sources.
//   node scripts/agent-icons.mjs
import sharp from "sharp";

const SIZE = 96;
const PLATE = "#ffffff";

// "mark": a bare logo, placed on a white plate with some air around it.
// "tile": an icon that already fills its own square, shown edge to edge.
const ICONS = [
  { id: "dot", file: "dot.svg", kind: "mark" },
  { id: "instinct", file: "instinct.png", kind: "tile" },
  { id: "chatgpt", file: "chatgpt.png", kind: "tile" },
  { id: "claude", file: "claude.svg", kind: "mark" },
  { id: "gemini", file: "gemini.png", kind: "mark" },
  { id: "muse", file: "muse.svg", kind: "mark" },
  { id: "grokbot", file: "grokbot.svg", kind: "tile" },
  { id: "hermes", file: "hermes.png", kind: "tile" },
  { id: "openclaw", file: "openclaw.svg", kind: "mark" },
  // Simple Icons ships this glyph in black. Claude Code's own colour is used here.
  { id: "claude-code", file: "claude-code.svg", kind: "mark", tint: "#D97757" },
  { id: "codex", file: "codex.png", kind: "tile" },
];

for (const icon of ICONS) {
  const source = `design/agent-icons/${icon.file}`;
  const inner = icon.kind === "mark" ? Math.round(SIZE * 0.66) : SIZE;

  let image = sharp(source, { density: 400 }).resize(inner, inner, {
    fit: icon.kind === "mark" ? "contain" : "cover",
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  });
  if (icon.tint) {
    // Keep the glyph's shape (its alpha) and paint it in one colour.
    const alpha = await image.ensureAlpha().extractChannel("alpha").toBuffer();
    image = sharp({ create: { width: inner, height: inner, channels: 3, background: icon.tint } }).joinChannel(alpha);
  }
  const layer = await image.png().toBuffer();

  await sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: PLATE } })
    .composite([{ input: layer, gravity: "centre" }])
    .webp({ quality: 90 })
    .toFile(`public/agents/${icon.id}.webp`);
}

console.log(`wrote ${ICONS.length} icons to public/agents/`);
