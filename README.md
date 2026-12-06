# Agent Moving Day

Portable memory for AI assistants: move what one assistant knows about you to the next one.

**Use it:** https://shlezz.github.io/agent-moving-day/

![A 30-second walk through the whole move](docs/demo.gif)

Personal assistants get better the longer you use them, because they learn you.
That knowledge lives on the vendor's side, so switching assistants means
starting from zero. Agent Moving Day is a small web app that walks you through
the move: copy a prompt, paste it into your current assistant, paste the result
back, review what came out, and get a ready-made file and prompt for the new
one.

Everything runs in your browser. Nothing is uploaded anywhere.

## How it works

Eight short screens, one thing on each.

| | Screen | What happens |
|---|---|---|
| 0 | Start | One sentence, one button. |
| 1 | Where from? | Pick the assistant that knows you. Pick several if you use several. |
| 2 | Export | Copy the export prompt, run it in the old assistant, paste the reply or drop the `.md` file. The app says in plain words what it found. |
| 3 | Review | Every item is one row. Edit it, or switch it off. Guesses are labelled as guesses. |
| 4 | Sensitive | Health, money and family details. Everything starts switched off. |
| 5 | Sort out overlaps | Only with more than one source. An assistant finds duplicates and conflicts, you decide each one on a card. |
| 6 | Where to? | Download `my-memory.md` and copy the import prompt. The new assistant says what it would save before saving anything. |
| 7 | Confirm and finish | Copy the final prompt. Done. |

<table>
  <tr>
    <td><img src="docs/screens/start.png" alt="The start screen" /></td>
    <td><img src="docs/screens/review.png" alt="The review screen" /></td>
    <td><img src="docs/screens/overlaps.png" alt="An overlap card" /></td>
  </tr>
</table>

Memory items can be in Hebrew, English or a mix: each line keeps its own text
direction and nothing is normalised. A step indicator under the header names every step and shows where you are;
a finished step can be clicked to go back to it, and "Start over" is always at
the top. The interface is in English, with light
and dark themes, and works on a phone. A Hebrew, right-to-left version of the
interface lives at `/he/`.

## What moves

| Moves | Does not move |
|---|---|
| What the assistant knows about you: profile, preferences, projects, people, tools you use, routines, open commitments, rules. | Chat history and files. |
| Sensitive details, only the ones you switch on. | Connectors, integrations and the assistant's built-in abilities. |
| Skills and workflows you taught it, as step-by-step instructions with a "when" line. | A working copy of a skill. The new assistant follows the instructions with its own tools. |

## Design

The look is "Desert Futurism": a warm retro-futurist storybook style, with an
earthy palette, soft shapes, a hint of paper grain and one nomad who is moving
house.

| Colour | Hex | Used for |
|---|---|---|
| Warm Ivory | `#FFF0D9` | The page. |
| Desert Sand | `#EBC99B` | Lines and quiet fills. |
| Golden Ochre | `#E9A34D` | The one accent, meaning "this moves": the main button, items switched on, counts. |
| Burnt Terracotta | `#C66B2B` | Progress, step numbers, link underlines. |
| Muted Olive | `#9B8C48` | Small supporting details. |
| Warm Charcoal | `#493B30` | Text. |

Headings and your own memory lines are set in Fraunces, the app's voice in
Assistant. The illustration's source is in [`design/`](design);
`node scripts/art.mjs` rebuilds the web versions in `public/art/`. The dark
theme is the same palette after sunset.

## Honest limits

- This is a one-time move, not a live sync.
- You get what the assistant is able and willing to report. Expect gaps.
- Assistants sometimes state guesses as facts. That is why there is a review step.
- Skills and workflows move as written instructions, not as working skills. The new assistant needs its own tools to carry them out, and the import prompt asks it to say which steps it cannot do.
- The new assistant decides how much it actually stores. The final prompt asks it to report what it could not save.
- Pasting your memory into a new assistant shares it with that vendor. The Sensitive screen exists so that this is a choice.

## Privacy

- **No server, no account, no analytics.** The site is static HTML, CSS and JavaScript.
- **Your data stays in the tab.** What you paste is kept in this browser's IndexedDB so a refresh does not lose it. "Delete everything from this browser" wipes it.
- **The app never calls an LLM.** Where judgement is needed (finding conflicts between two exports), it gives you a prompt to run in an assistant you choose, and reads the answer you paste back.
- **The browser enforces it.** The page ships a Content Security Policy that only lets it talk to its own origin, and an end-to-end test fails if any request leaves it. Fonts are bundled.

## Assistants

The export prompt is written to work with any assistant. The list in the app
comes from [`agents/agents.json`](agents/agents.json).

| Assistant | Tested end to end | Note shown in the app |
|---|---|---|
| Dot | yes | Dot and ChatGPT keep separate memories. Dot can save the file to the ChatGPT Library. |
| Instinct | yes | Lives in WhatsApp. Will not send internal files, but creates a new `.md` on request. |
| ChatGPT | no | Memory is under Settings → Personalization → Memory. |
| Claude, Gemini, Muse, Grokbot, Hermes, OpenClaw, Codex | no | None. |
| Claude Code | no (prompt), yes (CLI) | Keeps memory as files. See the CLI below. |
| Other | | You name it yourself. |

The round badges beside each name are two-letter monograms, not the
products' logos, which are trademarks of their owners.

`verified` is only set to `true` after the export prompt has been run against
that assistant for real. Notes are written from observed behaviour, never guessed.

## The format

One Markdown file: three header lines, eleven fixed sections, one item per line.

```
- [stated | inferred] [other?] [YYYY-MM-DD or YYYY-MM] content
```

The full definition, with every deviation the parser tolerates, is in
[SPEC.md](SPEC.md). The prompts are plain text files in [`prompts/`](prompts),
so they can be improved by pull request.

## Use the core in your own tool

`core/` is pure TypeScript with no DOM and no dependencies: a tolerant parser,
a serialiser, merge and reconcile helpers.

```ts
import { parse, serialize, mergeExports, summarize } from "./core";

const a = parse(textFromAssistantA, { source: "Dot", idPrefix: "A" });
const b = parse(textFromAssistantB, { source: "Instinct", idPrefix: "B" });

summarize(a);                    // { items: 55, sections: 9, unparsed: 0, ... }

const merged = mergeExports([a, b]);
merged.items[0].keep = false;    // review
const file = serialize(merged);  // my-memory.md, kept items only
```

## Read a self-hosted agent's files directly

Agents that keep memory as files on your own machine can be read exactly,
without asking the agent to summarise itself. One is supported so far, because
its real file layout was checked first: **Claude Code**.

```bash
npm run cli -- claude-code --out memory-export.md
npm run cli -- claude-code --project my-repo      # one project only
npm run cli -- claude-code --dir /path/to/projects
```

It reads `~/.claude/projects/*/memory/*.md` and writes the same format. Drop the
result into the web app to review it. Nothing is sent anywhere.

## Development

Requires Node 20 or newer.

```bash
npm install
npm run dev          # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm test` | Unit tests for `core/` and `cli/` (Vitest). |
| `npm run build` | Static export to `out/`. |
| `npm run test:e2e` | Playwright against the built site: both flows, persistence, delete, Hebrew, keyboard, "nothing leaves the browser", and WCAG AA checks on every screen. Run `npm run build` first. |
| `npm run check` | Lint, types, unit tests, build and end-to-end tests, in that order. |
| `npm run preview` | Serve `out/` locally. |

### Layout

```
core/        parser, serialiser, merge, reconcile. Pure TypeScript, fully tested.
  __fixtures__/   synthetic exports, one per known deviation
prompts/     the six prompts, as plain text
agents/      agents.json: name, url, per-agent note, verified flag
app/         the Next.js app
  steps/     one component per screen
  ui/        shared pieces: buttons, copy, drop zone, item row
  i18n/      English and Hebrew
  store.ts   the single store, persisted to IndexedDB
cli/         reads self-hosted agents' memory files
e2e/         Playwright tests
SPEC.md      the file format
PLAN.md      the original project plan
```

### Deploy

`npm run build` writes a static site to `out/`. Put it on any static host.

This repository deploys itself to GitHub Pages on every push to `main`
([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)). A fork only
needs Pages switched on with "GitHub Actions" as the source.

- Hosting under a sub-path (for example GitHub Pages project sites): set
  `NEXT_PUBLIC_BASE_PATH=/agent-moving-day` when building.
- Set `NEXT_PUBLIC_SITE_URL` to the public address so share links resolve.

### Contributing

- **Never commit a real export.** They contain family, health and financial
  details. Fixtures describe an invented person. `.gitignore` blocks the usual
  file names as a second line of defence.
- Found an export the parser trips on? Add a synthetic fixture that reproduces
  the shape, then a test.
- Tested an assistant end to end? Add or update it in `agents/agents.json` and
  say what you observed.
- Prompts are versioned text files. Changes are welcome with a note on which
  assistants you tried them on.

## Where this differs from PLAN.md

- **Next.js instead of Vite.** Same result (a static site, no server), built
  with the App Router and `output: "export"`.
- **The Hebrew interface is a route**, `/he/`, rendered at build time. There is
  no language switch in the header.
- **Skills and workflows** are a new eleventh section (format v0.4, export
  prompt v4). The plan moved memory only.
- **The reconcile prompt** gained two lines: what each input line looks like,
  and what to answer when nothing is found.
- **The import prompt** gets one extra paragraph when overlaps were skipped or
  a pair was kept as both, telling the new assistant to ask.
- **The assistant list** includes assistants the prompt has not been tested
  on yet, rather than only the two tested ones. `agents.json` records which
  is which.
- **Review hides Sensitive items**, which live only on their own screen.

## License

[MIT](LICENSE)
