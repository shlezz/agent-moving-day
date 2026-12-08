# Architecture

A short tour for people who want to change the code.

## The shape of it

```mermaid
flowchart LR
  subgraph Browser["Your browser tab. Nothing leaves it."]
    direction LR
    P["prompts/*.txt"] --> UI
    UI["app/ (Next.js screens)"] <--> S["store.ts (IndexedDB)"]
    UI --> C["core/ parse, merge, serialize"]
    C --> F["my-memory.md"]
  end
  A1["Old assistant"] -. "you copy the export prompt in" .-> A1
  A1 -. "you paste the reply back" .-> UI
  F -. "you give it the file and a prompt" .-> A2["New assistant"]
```

The dotted lines are you, copying and pasting. The app has no connection to
any assistant.

## Three parts

### `core/`: the format

Pure TypeScript, no DOM, no dependencies. Other tools can import it.

| File | What it does |
|---|---|
| `types.ts` | The data model: `MemoryItem`, `MemoryExport`, `Project`, `Skill`. |
| `sections.ts` | The eleven sections, and how a renamed heading is matched to one. |
| `parse.ts` | Text in, `MemoryExport` out. Tolerant: see the table in `SPEC.md`. Anything it cannot place goes to `unparsed`, never dropped. |
| `serialize.ts` | `MemoryExport` in, a memory file out. Its output parses back to the same items. |
| `merge.ts` | Combines exports. Folds only exact duplicates in the same section (and the same project or skill). Applies review edits. |
| `reconcile.ts` | Builds the item list for the overlap prompt and reads the assistant's reply. Ignores malformed lines and unknown ids. |
| `prompts.ts` | Fills `{{placeholders}}` in the prompt templates. |

Every known deviation has a synthetic fixture in `core/__fixtures__/` and a
test in `core/__tests__/`.

### `app/`: the interface

A Next.js App Router project built with `output: "export"`, so the result is
static files.

| Path | What it holds |
|---|---|
| `(en)/`, `he/` | Two root layouts, one per language. Each renders the same `App`. |
| `root-shell.tsx` | `<html>`, fonts, metadata, the Content Security Policy, and a tiny inline script that applies the saved theme before first paint. |
| `App.tsx` | The shell: header, step indicator, the current screen, footer, dialogs. Also keeps the address bar and the browser's Back button in step with the flow, and handles Enter and Escape. |
| `store.ts` | The single store (Zustand), persisted to IndexedDB. Holds the pasted exports and an overlay of the user's review edits. `wipe()` deletes everything. |
| `lib/flow.ts` | Which screens exist for this move, whether the current one can continue, and which screen a link or a Back press may land on. |
| `steps/` | One component per screen. |
| `ui/` | Shared pieces: buttons and copy, prompt block, drop zone, item row, stepper, dialogs. |
| `i18n/` | English and Hebrew dictionaries. Strings that take numbers are functions. |
| `globals.css` | Design tokens and the component classes. |

Two ideas worth knowing:

- **Exports are never edited.** What the user changes in Review (keep or
  remove, new text) is stored as an overlay keyed by item id. The working set
  is derived: `applyEdits(mergeExports(exports), edits)`. Replacing one
  export drops only that source's edits.
- **Item ids carry their source.** Each source gets a letter, so ids look like
  `A12` and `B3`. That is what the overlap prompt shows an assistant, and what
  its reply is matched against.

### `prompts/` and `agents/`

Plain files, so they can be improved by pull request without touching code.

- `prompts/*.txt` are read at build time by `app/lib/content.ts` and baked
  into the page.
- `agents/agents.json` lists the assistants: name, optional web address, an
  optional per-assistant note, and a `verified` flag.

## What the app must never do

- Call a server or an LLM, or add analytics, accounts or cookies. The
  Content Security Policy blocks it and `e2e/behaviour.spec.ts` fails if a
  request leaves the page.
- Resolve a conflict by itself. Conflicts are always a card.
- Drop a line silently. Unplaced lines are counted and shown.
- Switch on a Sensitive item, or one that may be someone else's, by default.

## Tests

| Where | What |
|---|---|
| `core/__tests__/`, `cli/__tests__/` | Vitest. Parser tolerance, round trips, merge rules, reconcile parsing, prompt filling. |
| `e2e/happy-path.spec.ts` | The whole move, once with one assistant and once with two. |
| `e2e/behaviour.spec.ts` | Refresh, delete, start over, unreadable lines, file drop, keyboard, Back button, Hebrew, dark theme, and "nothing leaves the browser". |
| `e2e/a11y.spec.ts` | WCAG AA checks with axe on every screen, in both themes and both languages. |

Browser tests run against the real static export in `out/`.

## Scripts

| Script | What it does |
|---|---|
| `scripts/art.mjs` | Builds the web versions of the illustration from `design/`. |
| `scripts/readme-shots.mjs` | Takes the screenshots in `docs/screens/`. |
| `scripts/record.mjs` | Records `docs/demo.gif`. Needs ffmpeg. |
| `scripts/video.mjs` | Makes the short vertical video in `docs/video/`. It plays `video/stage.html`, a page that runs the whole film with the real app inside a phone frame, records every frame, synthesises the sound effects and writes an MP4. Needs ffmpeg. |
| `scripts/brand-images.mjs` | Renders the share image and the touch icon. |
| `scripts/screens.mjs` | Walks the flow and saves every screen, for visual checks. |
