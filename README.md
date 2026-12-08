<p align="center">
  <a href="https://shlezz.github.io/agent-moving-day/">
    <img src="docs/screens/start.webp" alt="Agent Moving Day: Moving to a new AI assistant? Take what it knows about you." width="100%" />
  </a>
</p>

<h1 align="center">Agent Moving Day</h1>

<p align="center">
  Portable memory for AI assistants.<br />
  Move what one assistant knows about you to the next one.
</p>

<p align="center">
  <a href="https://shlezz.github.io/agent-moving-day/"><b>Open the app</b></a>
  &nbsp;·&nbsp;
  <a href="SPEC.md">The file format</a>
  &nbsp;·&nbsp;
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<p align="center">
  <a href="https://github.com/shlezz/agent-moving-day/actions/workflows/ci.yml"><img src="https://github.com/shlezz/agent-moving-day/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <a href="LICENSING.md"><img src="https://img.shields.io/badge/app-PolyForm%20Noncommercial-493B30" alt="The app is under the PolyForm Noncommercial license" /></a>
  <a href="LICENSING.md"><img src="https://img.shields.io/badge/format%20and%20core-MIT-C66B2B" alt="The format and core are under the MIT license" /></a>
  <img src="https://img.shields.io/badge/runs-in%20your%20browser-E9A34D" alt="Runs in your browser" />
  <img src="https://img.shields.io/badge/uploads-nothing-9B8C48" alt="Uploads nothing" />
</p>

---

Personal assistants get better the longer you use them, because they learn
you. That knowledge lives on the vendor's side, so switching assistants means
starting from zero. Memory is the lock-in.

Agent Moving Day is a small web app that walks you through the move. You copy
a prompt into your current assistant, paste its answer back, review every line,
and leave with a file and a prompt for the new one. It takes about five
minutes.

**Everything runs in your browser. Nothing is uploaded anywhere.**

![A short walk through the whole move](docs/demo.gif)

There is also a [30-second vertical video](docs/video/agent-moving-day-short.mp4)
for phone feeds, with sound.

## Contents

- [The move, step by step](#the-move-step-by-step)
- [What moves, and what does not](#what-moves-and-what-does-not)
- [Honest limits](#honest-limits)
- [Privacy](#privacy)
- [Assistants](#assistants)
- [The format](#the-format)
- [The prompts](#the-prompts)
- [For developers](#for-developers)
- [Design](#design)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License and credits](#license-and-credits)

## The move, step by step

Eight short screens, one thing on each. A step indicator under the header
shows where you are, a finished step can be clicked to go back to it, and
"Start over" is always at the top.

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screens/where-from.webp" alt="The Where from screen" /><br />
      <b>1. Where from?</b><br />
      Pick the assistant that knows you. If you use several, pick them all.
    </td>
    <td width="50%" valign="top">
      <img src="docs/screens/export.webp" alt="The Export screen" /><br />
      <b>2. Export</b><br />
      Copy the export prompt, run it in the old assistant, then paste its reply or drop the <code>.md</code> file. The app says in plain words what it found.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <img src="docs/screens/review.webp" alt="The Review screen" /><br />
      <b>3. Review</b><br />
      Every item is one row. Edit it, or switch it off. Guesses are labelled as guesses, and anything that may be someone else's starts off.
    </td>
    <td valign="top">
      <img src="docs/screens/skills.webp" alt="Skills and workflows in Review" /><br />
      <b>Skills and workflows</b><br />
      Procedures you taught the assistant come across as steps, grouped under each skill with a line saying when it is used.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <img src="docs/screens/sensitive.webp" alt="The Sensitive screen" /><br />
      <b>4. Sensitive</b><br />
      Health, money and family details get their own screen. Everything starts switched off.
    </td>
    <td valign="top">
      <img src="docs/screens/overlaps.webp" alt="An overlap card" /><br />
      <b>5. Sort out overlaps</b><br />
      Only with more than one source. An assistant finds duplicates and conflicts, and you decide each one on a card. Nothing is resolved for you.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <img src="docs/screens/where-to.webp" alt="The Where to screen" /><br />
      <b>6. Where to?</b><br />
      Download <code>my-memory.md</code> and copy the import prompt. The new assistant says what it would save before it saves anything.
    </td>
    <td valign="top">
      <img src="docs/screens/finish.webp" alt="The finish screen" /><br />
      <b>7. Confirm and finish</b><br />
      Copy the final prompt. The file is yours to keep, and works with any assistant.
    </td>
  </tr>
</table>

It works on a phone, since many assistants live in messaging apps, and it has
a dark theme.

<p align="center">
  <img src="docs/screens/start-phone.webp" alt="The start screen on a phone" width="24%" />
  <img src="docs/screens/review-phone.webp" alt="The review screen on a phone" width="24%" />
  <img src="docs/screens/overlaps-phone.webp" alt="An overlap card on a phone" width="24%" />
  <img src="docs/screens/where-to-phone.webp" alt="The where-to screen on a phone" width="24%" />
</p>

<p align="center">
  <img src="docs/screens/start-dark.webp" alt="The start screen in the dark theme" width="49%" />
  <img src="docs/screens/review-dark.webp" alt="The review screen in the dark theme" width="49%" />
</p>

Memory items can be in Hebrew, English or a mix: each line keeps its own text
direction and nothing is normalised. The interface is in English; a Hebrew,
right-to-left version of the interface is at
[`/he/`](https://shlezz.github.io/agent-moving-day/he/).

## What moves, and what does not

| Moves | Does not move |
|---|---|
| What the assistant knows about you: profile, preferences, projects, people, tools you use, routines, open commitments, rules. | Chat history and files. |
| Sensitive details, only the ones you switch on. | Connectors, integrations and the assistant's built-in abilities. |
| Skills and workflows you taught it, as step-by-step instructions with a "when" line. | A working copy of a skill. The new assistant follows the instructions with its own tools. |

## Honest limits

- This is a one-time move, not a live sync.
- You get what the assistant is able and willing to report. Expect gaps.
- Assistants sometimes state guesses as facts. That is why there is a review step.
- Skills and workflows move as written instructions, not as working skills. The import prompt asks the new assistant to say which steps it cannot do.
- The new assistant decides how much it actually stores. The final prompt asks it to report what it could not save.
- Pasting your memory into a new assistant shares it with that vendor. The Sensitive screen exists so that this is a choice.

## Privacy

- **No server, no account, no analytics.** The site is static files.
- **Your data stays in the tab.** What you paste is kept in this browser's IndexedDB so that a refresh does not lose it. "Delete everything from this browser" wipes it.
- **The app never calls an LLM.** Where judgement is needed, it gives you a prompt to run in an assistant you choose, and reads the answer you paste back.
- **The browser enforces it.** The page ships a Content Security Policy that only lets it talk to its own origin, and an automated test fails if any request leaves it. Fonts and images are bundled.

The full picture, including known limits and how to report a problem, is in
[SECURITY.md](SECURITY.md).

## Assistants

The export prompt is written to work with any assistant. The list in the app
comes from [`agents/agents.json`](agents/agents.json).

| Assistant | Export tried for real | Note shown in the app |
|---|---|---|
| Dot | yes, with an earlier version of the prompt | Dot and ChatGPT keep separate memories. Dot can save the file to the ChatGPT Library. |
| Instinct | yes, with an earlier version of the prompt | Lives in WhatsApp. Will not send internal files, but creates a new `.md` on request. |
| ChatGPT | not yet | Memory is under Settings → Personalization → Memory. |
| Claude, Gemini, Muse, Grokbot, Hermes, OpenClaw, Codex | not yet | None. |
| Claude Code | prompt not yet, CLI yes | Keeps memory as files. See the [command-line tool](#read-a-self-hosted-agents-files-directly). |
| Other | | You name it yourself. |

**What has and has not been tried.** The export prompt was run against two
real assistants while the format was being designed, and the findings shaped
it. The current export prompt (v4, which adds skills) and the two import
prompts have not yet been run end to end against a real assistant by the
maintainers. The parser, the merge and the interface are covered by automated
tests; how well each assistant follows the prompts is the open question.

`verified` in `agents.json` means the export prompt has been run against that
assistant for real. Notes are written from observed behaviour, never guessed.
Tried one? [Tell us how it went](https://github.com/shlezz/agent-moving-day/issues/new?template=assistant_report.yml).

The icon beside each name in the app is the product's own, shown only so you
can recognise the assistant you use. Names and icons belong to their owners,
are not covered by this repository's licenses, and this project is not
affiliated with or endorsed by any of them. Where each icon came from is listed
in [`design/agent-icons/`](design/agent-icons/README.md).

## The format

One Markdown file: three header lines, eleven fixed sections, one item per line.

```
Agent name: Juniper
Export date: 2026-11-30
Not covered: anything said before March 2026

## 1. Profile
- [stated] [2026-03-14] I live in Haifa.
- [inferred] I am most productive in the morning.

## 11. Skills and workflows
### Weekly studio report
when: every Friday afternoon
- [stated] Pull this week's new sign-ups from the dashboard.
- [stated] Draft a five-line summary and show it to me before sending.
```

- `stated` means you said it. `inferred` means the assistant concluded it.
- `[other?]` marks an item that may belong to someone else in the household.
- It is plain Markdown: readable without any tool.

The full definition, with every deviation the parser tolerates, is in
[SPEC.md](SPEC.md).

## The prompts

Six plain-text files in [`prompts/`](prompts), so they can be improved by pull
request. The app fills in the placeholders.

| File | When it is used |
|---|---|
| `export.v4.txt` | Run in the old assistant to get its memory in the format. |
| `fixup.txt` | Offered only when some lines could not be read. |
| `gapcheck.txt` | Optional: asks the old assistant whether anything is missing. |
| `reconcile.txt` | With several sources: asks an assistant to find duplicates and conflicts. It only names pairs; you decide. |
| `import-dryrun.txt` | Run in the new assistant with the file. It reports what it would save, and waits. |
| `import-commit.txt` | The final go-ahead. |

## For developers

Requires Node 20 or newer.

```bash
git clone https://github.com/shlezz/agent-moving-day.git
cd agent-moving-day
npm install
npm run dev          # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm test` | Unit tests for `core/` and `cli/` (Vitest). |
| `npm run build` | Static export to `out/`. |
| `npm run test:e2e` | Playwright against the built site: both flows, persistence, delete, start over, Hebrew, keyboard, "nothing leaves the browser", and WCAG AA checks on every screen. Run `npm run build` first. |
| `npm run check` | Lint, types, unit tests, build and browser tests, in that order. |
| `npm run preview` | Serve `out/` locally. |

### Layout

```
core/        parser, serialiser, merge, reconcile. Pure TypeScript, fully tested.
  __fixtures__/   synthetic exports, one per known deviation
prompts/     the six prompts, as plain text
agents/      agents.json: name, url, per-assistant note, verified flag
app/         the Next.js app
  steps/     one component per screen
  ui/        shared pieces: buttons, copy, drop zone, item row, stepper
  i18n/      English and Hebrew
  store.ts   the single store, persisted to IndexedDB
cli/         reads self-hosted agents' memory files
e2e/         Playwright tests
design/      the illustration's source
docs/        architecture notes, the original plan, screenshots
SPEC.md      the file format
```

How the pieces fit together is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

### Use the core in your own tool

`core/` has no DOM and no dependencies: a tolerant parser, a serialiser, and
merge and reconcile helpers. It is MIT-licensed, like the format and the
prompts, so it can go into any project, commercial ones included.

```ts
import { parse, serialize, mergeExports, summarize } from "./core";

const a = parse(textFromAssistantA, { source: "Dot", idPrefix: "A" });
const b = parse(textFromAssistantB, { source: "Instinct", idPrefix: "B" });

summarize(a);                    // { items: 55, sections: 9, unparsed: 0, ... }

const merged = mergeExports([a, b]);
merged.items[0].keep = false;    // review
const file = serialize(merged);  // my-memory.md, kept items only
```

### Read a self-hosted agent's files directly

Agents that keep memory as files on your own machine can be read exactly,
without asking the agent to summarise itself. One is supported so far, because
its real file layout was checked first: **Claude Code**.

```bash
npm run cli -- claude-code --out memory-export.md
npm run cli -- claude-code --project my-repo      # one project only
npm run cli -- claude-code --dir /path/to/projects
```

It reads `~/.claude/projects/*/memory/*.md` and writes the same format. Drop
the result into the web app to review it. Nothing is sent anywhere.

### Deploy

`npm run build` writes a static site to `out/`. Put it on any static host.

This repository deploys itself to GitHub Pages on every push to `main`
([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)). A fork only
needs Pages switched on with "GitHub Actions" as the source.

- Hosting under a sub-path: set `NEXT_PUBLIC_BASE_PATH=/your-path` when building.
- Set `NEXT_PUBLIC_SITE_URL` to the public address so share links resolve.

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
Assistant, prompts in IBM Plex Mono. The dark theme is the same palette after
sunset. Every colour pair is checked against WCAG AA by the test suite, in
both themes.

The illustration's source is in [`design/`](design), and
`node scripts/art.mjs` rebuilds the web versions in `public/art/`.

## Roadmap

Not built yet, roughly in order of usefulness:

- **Real-world testing.** Run the whole move, export and import, against
  real assistants with the current prompts, and record what each one does.
  This is the most valuable thing anyone can contribute.
- **Flag suspicious items in Review**: links, commands, and text that reads
  like an instruction to an assistant.
- **Copy real skill files for self-hosted agents**, where a skill is a folder
  on disk and can move as it is.
- **More self-hosted agents in the command-line tool**, each after its file
  layout has been checked.
- **Offer to delete from the browser on the finish screen.**

Deliberately out of scope: accounts, cloud storage or sync, calling an LLM
from the app, and moving chat history.

The original project plan, and where the build departed from it, is in
[docs/PLAN.md](docs/PLAN.md) and the [changelog](CHANGELOG.md).

## Contributing

Contributions are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md); the
one hard rule is **never share a real memory export**, in an issue, a pull
request, a fixture or a screenshot. Everything in this repository describes an
invented person.

- [Something is broken](https://github.com/shlezz/agent-moving-day/issues/new?template=bug_report.yml)
- [An export was not read correctly](https://github.com/shlezz/agent-moving-day/issues/new?template=parser_issue.yml)
- [I tried it with an assistant](https://github.com/shlezz/agent-moving-day/issues/new?template=assistant_report.yml)
- [An idea](https://github.com/shlezz/agent-moving-day/issues/new?template=feature_request.yml)

Please also read the [code of conduct](CODE_OF_CONDUCT.md), and report
security problems privately as described in [SECURITY.md](SECURITY.md).

## License and credits

Two licenses, depending on the folder. The details are in
[LICENSING.md](LICENSING.md).

| What | License | In plain words |
|---|---|---|
| `SPEC.md`, `prompts/`, `core/` | [MIT](LICENSE-MIT) | The format, the prompts and the parser. Use them for anything, including commercial products. |
| Everything else | [PolyForm Noncommercial 1.0.0](LICENSE) | The app, its design and illustration. Free to use, study, change and share for non-commercial purposes. Not to be sold or used commercially. |

Using the hosted app to move your own memory needs no license at all.

- Typefaces: Fraunces, Frank Ruhl Libre, Assistant and IBM Plex Mono, all
  under the SIL Open Font License, bundled at build time.
- The nomad illustration was generated with an AI image tool for this project.
- Built with Next.js, React, Zustand, Vitest and Playwright.
