# Agent Moving Day: project plan

> **This is the original project plan, kept for history.** It is the brief the
> first version was built from. The project has moved on since, so where this
> file and the code disagree, the code, [SPEC.md](../SPEC.md) and the
> [README](../README.md) are right.
>
> Where the build departed from this plan:
>
> - **Next.js instead of Vite.** Same result: a static site, no server.
> - **Skills and workflows** are a new eleventh section (format v0.4, export
>   prompt v4). The plan moved memory only.
> - **An illustration and a step indicator.** The plan asked for no
>   illustrations and only a thin progress line. The design is now "Desert
>   Futurism", with a named stepper and a Start over button in the header.
> - **Hebrew is a route**, `/he/`, built ahead of time, with no language
>   switch in the header.
> - **The reconcile prompt** gained two lines: what each input line looks
>   like, and what to answer when nothing is found.
> - **The import prompt** gets one extra paragraph when overlaps were skipped
>   or a pair was kept as both, and asks which skills can be carried out.
> - **The assistant list** includes assistants the prompt has not been tested
>   on yet. `agents/agents.json` records which is which.
> - **Review hides Sensitive items**, which live only on their own screen.

Name: **Agent Moving Day**. Repo and package: `agent-moving-day`.
Portable memory for AI assistants: move what one assistant knows about you to the next one.

This file is the full brief for building the project in Claude Code. Read it top to bottom before writing code. Section 12 has the build order.

---

## 1. What we are building

A small open-source web app that moves what one AI assistant knows about you to another assistant.

The user walks through a few clean steps: copy a prompt, paste it into their current assistant, paste the result back, review what came out, and get a ready-made prompt and file for the new assistant. Everything runs in the browser. Nothing is uploaded anywhere.

## 2. Why

- Personal assistants get better the longer you use them, because they learn you. That knowledge lives on the vendor's side, so switching assistants means starting from zero. Memory is the lock-in.
- No vendor ships real export. Asked directly, one assistant said it cannot show or send its memory files; another said there is "no file view or export of individual notes". Both offered a summary instead.
- Several open formats for portable AI memory were proposed in 2026 (MacPaw Portable Memory, Open Memory Interchange, an IETF draft, others). None is adopted by a major assistant, and all are aimed at developers.
- Anyone can write an export prompt by hand. Almost nobody does, and the result is messy. **The product is the experience**: a guided flow that makes a 30-minute fiddly job into a 5-minute calm one, with a review step in the middle.

### What we already proved

We ran the export prompt against two real assistants (Dot by OpenAI and Instinct), in two rounds.

| | Round 1 prompt | Round 2 prompt |
|---|---|---|
| Instinct | ~90 items | ~55 items |
| Dot | ~150 items | ~70 items |

Findings that shaped this plan:

1. **Both assistants follow a fixed structure when asked.** Both can also save the result as a Markdown file.
2. **The two assistants knew different halves of the same person.** Almost no overlap: one knew family, travel and shopping, the other knew work and design. One knew the user had a startup but not its name; the other knew the name. The merged file is worth more than either.
3. **Without tight definitions, tags drift.** In round 1 one assistant marked nearly everything `stated`, including one-off questions. Round 2 fixed it.
4. **Noise is the main failure mode.** Round 1 returned a log of one-off questions. A "durable only" rule fixed it, but also wiped open commitments, so that rule must not apply to time-bound sections.
5. **Shared accounts pollute the profile.** One assistant had chats from another household member mixed in. An `[other?]` tag handles it.
6. **Sensitive data leaks through by default.** Blocking passwords is not enough: health questions, pension details and children's birthdays came through. They need their own section, off by default.
7. **A real conflict appeared**: the two assistants inferred different home areas. The tool must surface this, never resolve it silently.
8. **Small format deviations will break a strict parser** (see section 6.4).

## 3. Principles

1. **Local only.** No backend, no account, no analytics. Data stays in the browser tab. One visible "delete everything" control.
2. **The user reviews everything** before it goes to a new assistant.
3. **Honest about limits.** An assistant reports only what it can retrieve. It can miss things and can invent things. Say so in the UI and the README.
4. **One thing per screen.** No dashboards, no settings page, no sidebar.
5. **The user's own assistants are the intelligence.** The app never calls an LLM API. When something needs judgement (finding conflicts between two exports), the app generates a prompt, the user runs it in an assistant, and pastes the answer back.
6. **Open format, tolerant parser.** Strict in what we ask for, forgiving in what we accept.

## 4. Kinds of agents

| Kind | Examples | Where memory lives | How we get it |
|---|---|---|---|
| A. Closed, cloud | Instinct, Muse, ChatGPT memory, Dot | Vendor database. The agent itself cannot read it as files. | Export prompt. The agent writes a summary in our format. |
| B. Closed, with its own cloud computer | Grokbot, Dot | Varies per product. Check each one by asking it. Dot answered "no file view or export". | Export prompt. Treat as kind A unless proven otherwise. |
| C. Open or self-hosted | Hermes, OpenClaw, Claude Code, Codex | Files on a machine the user controls. | Export prompt works. Later: read the files directly for a full, exact copy. |

**Decision:** the export prompt works on every kind, so it is the one path the MVP supports. Direct file reading for kind C is an upgrade in a later milestone, not a requirement.

Per-agent notes to show in the UI:

- **Dot / ChatGPT:** there are two separate memories, ChatGPT memory (Settings → Personalization → Memory) and Dot's own. Run the export in Dot, and consider a second run in regular ChatGPT. Dot can save files to the ChatGPT Library.
- **Instinct:** lives in WhatsApp. It will not send its internal files but will create a new `.md` file on request.
- **Others:** verify behaviour before writing a note. Do not guess.

## 5. The user flow

Eight screens. A thin progress line at the top. Back is always available. State survives a refresh.

**0. Start**
One sentence, one button.
"Moving to a new AI assistant? Take what it knows about you." → `Start moving day`
Below, small: "Runs in your browser. Nothing is uploaded."

**1. Where from?**
Chips for known assistants plus "Other". Multi-select. Most users pick one.

**2. Export** (repeats once per selected source)
Three numbered actions on one screen:
1. `Copy prompt` button. Shows a quiet "Copied" confirmation.
2. A one-line tip for this assistant (from the notes in section 4), plus "Open [assistant]" link where a URL exists.
3. A large drop zone: paste text or drop the `.md` file.

The moment content lands, parse it and show the result in plain words: "Found 55 items in 9 sections." If lines could not be read, say how many and offer a `Copy fix-up prompt` button (prompt B). Never show a raw error.

**3. Review**
The heart of the app. Sections stacked vertically, collapsed by default except the first. Each item is one row:
- the text, editable inline
- a small badge: `you said` / `assistant guessed`
- source assistant and date, in muted text
- a keep/remove toggle

Quick actions at the top: "Remove all guesses", "Remove everything marked as maybe someone else's". A running count: "48 of 55 items will move."

Items tagged `[other?]` start switched off.

**4. Sensitive**
Its own screen, everything off by default. Plain explanation: "These are about health, money or family members. Choose what moves." Per-item toggles.

**5. Sort out overlaps** (only when there is more than one source)
The app gives the user a reconcile prompt (prompt D) to run in the target assistant, and takes the answer back. Then shows one card at a time:
- duplicate: "These look like the same thing." → keep first / keep second / keep both
- conflict: "These disagree." → pick one / keep both / edit

Skippable. If skipped, both versions move and the import prompt tells the new assistant to ask.

**6. Where to?**
Pick the target assistant. Then two actions:
1. `Download my-memory.md`
2. `Copy import prompt` (prompt E, the dry run)

Short instruction: "Give your new assistant the file and the prompt. It will tell you what it would save before saving anything."

**7. Confirm and finish**
`Copy final prompt` (prompt F, the commit). Then a done state:
- "Keep `my-memory.md` somewhere safe. It is yours and works with any assistant."
- `Start over` and `Delete everything from this browser`.

### Experience rules

- One primary button per screen. Secondary actions are text links.
- Large type, generous spacing, one accent colour, no illustrations, no marketing copy inside the flow.
- Prompts are shown in a monospace block, collapsed to about six lines with "Show full prompt". Most users only need the copy button.
- Every paste gives feedback within 100 ms.
- Text direction per item: memory items are often Hebrew or mixed. Use `dir="auto"` on every item and input. The UI ships in English first, with Hebrew and full RTL as a later milestone.
- Works on a phone. Many assistants live in messaging apps, so the user may do the whole thing on mobile. Copy buttons must work on iOS Safari and Android Chrome.
- Keyboard: Enter advances, Escape goes back, Tab order is sane.
- Empty and failure states are written as help, never as errors.
- No sign-up wall, no cookie banner, no chat widget.

## 6. The format (v0.3)

A single Markdown file, `memory-export.md` from an assistant or `my-memory.md` from the app.

### 6.1 Header

```
Agent name: <name>
Export date: YYYY-MM-DD
Not covered: <one line>
```

### 6.2 Sections

```
## 1. Profile
## 2. Interests and personal preferences
## 3. Communication preferences
## 4. Projects
## 5. People
## 6. Tools and accounts I use
## 7. Routines and standing responsibilities
## 8. Open commitments
## 9. Rules and boundaries
## 10. Sensitive
```

Projects use a sub-heading per project and a status line:

```
### Project name
status: free text, no tags
- [stated] [2026-11-24] key fact
```

### 6.3 Items

One item per line:

```
- [stated | inferred] [other?] [YYYY-MM-DD or YYYY-MM] content
```

- `stated`: the user said it as a fact about themselves.
- `inferred`: the assistant concluded it. Anything the user only asked about is `inferred` or left out.
- `[other?]`: optional. The item may belong to someone else in the household.
- Date: optional. For section 8 it means "last known true".
- Content is written in the first person, in the language the user originally used.
- An empty section contains the single word `none`.

Rules for what goes where:
- A person's name and relationship go in People. Personal details about them (birthday, employer, medical) go in Sensitive.
- Sections 1–6, 9, 10 hold durable items only. Sections 7 and 8 hold everything currently active.
- Never: passwords, API keys, payment details, ID numbers.

### 6.4 Parser tolerance

All of these appeared in real exports and must parse without complaint:

- Header written as bullets (`- Agent name: X`) or as plain lines.
- Tags in any order: `[inferred] [2026-11] [other?]` and `[inferred] [other?] [2026-11]`.
- Partial dates (`2026-11`), date ranges (`2026-12-02–03`), missing dates.
- A `status:` line that itself carries tags. Strip them.
- A People entry written as a paragraph with several tags inside one line. Split at each tag into separate items.
- Items with no tag at all. Keep them, mark as `untagged`, show them in Review with a neutral badge.
- Stray lines such as `Health: none` inside a section. Ignore.
- An item sitting after a blank line under the wrong section. Keep it where it is.
- Unknown or renamed headings. Match by leading number first, then by keyword. Anything unmatched goes to an "Other" section, never dropped.
- A first-level title line (`# Memory export`) and free-text notes before section 1.
- Hebrew, English and mixed lines. Do not normalise the text.
- Content wrapped in a code fence.

Anything the parser cannot place is counted and reported to the user, with the fix-up prompt on offer.

### 6.5 Data model

```ts
type Tag = 'stated' | 'inferred' | 'untagged';

interface MemoryItem {
  id: string;            // assigned by the app, stable within a session
  section: SectionId;    // 1..10 or 'other'
  project?: string;      // for section 4
  tag: Tag;
  maybeOther: boolean;   // [other?]
  date?: string;         // as written
  text: string;
  source: string;        // agent name
  keep: boolean;         // review state
}

interface MemoryExport {
  agent: string;
  exportDate?: string;
  notCovered?: string;
  projects: { name: string; status?: string }[];
  items: MemoryItem[];
  unparsed: string[];    // lines we could not place
}
```

## 7. Prompts

Stored as plain text files in `prompts/`, versioned, so people can improve them by pull request. The app fills in the placeholders.

### A. Export (v3)

```
I'm moving what you know about me to a portable format I own.
Go through your memory of me one category at a time.

Include only durable items: things likely to still be true or
useful three months from now. Leave out one-off questions.
This rule does not apply to categories 7 and 8: list
everything that is currently open or active there.

Categories:
1. Profile
2. Interests and personal preferences (hobbies, food, taste)
3. Communication preferences
4. Projects (use "### Project name", then a line
   "status: ..." with no tags, then up to 8 key facts.
   No asset-level specs.)
5. People (one line per person: name, relationship to me.
   Further facts about them go on separate lines.)
6. Tools and accounts I use (names only)
7. Routines and standing responsibilities you handle for me
8. Open commitments (each with the date it was last true)
9. Rules and boundaries
10. Sensitive: health, finances, and personal details about
    family members (birthdays, employer, medical). The name
    and relationship stay in People; the details go here.

Format, one item per line, never a paragraph:
- [stated | inferred] [other?] [YYYY-MM-DD or YYYY-MM] content

Tags:
- stated = I said it as a fact about myself.
- inferred = you concluded it from what I did or asked.
- If I only asked about something, it is inferred, or left out.
- [other?] is optional: add it only if the item may belong to
  someone else in my household.
- The date is optional: omit it if unknown.

Rules:
- Write every item in the first person, as me ("I prefer...").
- Keep each item in the language I originally used.
- No passwords, API keys, payment details or ID numbers.
- If a category is empty, write "none".
- Start the file with three lines: "Agent name:",
  "Export date:", "Not covered:".

Save this as memory-export.md and give me the file.
If you cannot save files, reply with it in one code block.
```

### B. Fix-up (shown only when lines failed to parse)

```
Some lines in your export did not follow the format, so I
could not read them. Here they are:

{{unparsed_lines}}

Rewrite only these, one item per line, as:
- [stated | inferred] [other?] [YYYY-MM-DD or YYYY-MM] content
Put each under its category heading. Reply in one code block.
```

### C. Gap check (optional link on the Export screen)

```
Look at the export you just made. Is there anything durable
you know about me that is missing from it? Check each of the
ten categories once more. Reply only with the missing items,
in the same format, under their category headings. If nothing
is missing, reply "nothing missing".
```

### D. Reconcile (multi-source only)

```
Below are memory items about me from {{n}} different
assistants. Each has an ID. Find pairs that are duplicates
(same fact) or conflicts (cannot both be true). Items in
different languages can still be duplicates.

Reply only with lines in this exact form, nothing else:
DUPLICATE <id> <id>
CONFLICT <id> <id> | <six words or fewer on what differs>

Do not resolve anything. Do not save anything.

{{items_with_ids}}
```

The app parses the reply, ignores malformed lines and unknown IDs, and builds the cards for screen 5.

### E. Import, dry run

```
Attached is a memory file about me, in a standard format,
that I prepared from other assistants. Do not save anything
yet.

1. Read it and tell me, section by section: how many items
   are new to you, how many you already know, and which ones
   conflict with something you already know.
2. For each conflict, show both versions.
3. List the items under "Rules and boundaries" back to me in
   full, so I can confirm you read them correctly.
4. Wait for my approval before saving anything.
```

### F. Import, commit

```
Approved. Save the new items to your memory.
- For conflicts, use the version from the file unless I told
  you otherwise above.
- Treat "inferred" items as likely but unconfirmed.
- Treat "Rules and boundaries" as instructions from me that
  apply from now on.
- Items under "Open commitments" are a snapshot from
  {{export_date}}: ask me before acting on any of them.
When you are done, tell me in two lines what you saved and
what you could not save.
```

## 8. Merge rules

- Never resolve a conflict automatically. Always a card.
- Suggested default on a card: `stated` over `inferred`, then newer over older. The user confirms.
- Exact and near-exact duplicates within the same section (same normalised text) are merged without asking; the kept item lists both sources.
- Cross-language and semantic duplicates come only from the reconcile prompt.
- `[other?]` items and all of section 10 start switched off.
- `my-memory.md` is written in the same format as section 6, with `Agent name: merged (A, B)`.

## 9. Tech

- Vite, React, TypeScript. Static site, no server.
- `core/`: parser, serialiser, merge. Pure TypeScript, no DOM, fully unit-tested. This is the part other tools can reuse.
- State in a single store, persisted to IndexedDB. One function wipes it.
- No external requests at runtime. Fonts and assets bundled.
- Styling: plain CSS variables or Tailwind. Light and dark.
- Tests: Vitest for `core/`, Playwright for the happy path of the wizard.
- Deploy: any static host. License: MIT.

### Repo layout

```
/core
  parse.ts  serialize.ts  merge.ts  reconcile.ts  types.ts
  /__fixtures__   synthetic exports, one per known deviation
  /__tests__
/prompts
  export.v3.txt  fixup.txt  gapcheck.txt  reconcile.txt
  import-dryrun.txt  import-commit.txt
/agents
  agents.json     name, url, per-agent tip, verified flag
/app
  /steps          one component per screen
  store.ts  App.tsx
SPEC.md           the format, taken from section 6
README.md
PLAN.md           this file
```

## 10. Fixtures

Write synthetic exports for an invented person. **Never commit real exports**: they contain family, health and financial details.

One fixture per deviation in section 6.4, plus:
- `clean.md`: follows the spec exactly.
- `noisy-v1.md`: imitates a round-1 export, about 150 items, a long "Possibly missed" tail of one-off questions, almost everything tagged `stated`.
- `pair-a.md` and `pair-b.md`: two assistants, little overlap, one exact duplicate, one cross-language duplicate, one conflict on home town.
- `hebrew-mixed.md`: Hebrew and English items, Hebrew headings inside projects.

## 11. Honest limits (goes in the README)

- This is a one-time move, not a live sync.
- You get what the assistant is able and willing to report. Expect gaps.
- Assistants sometimes state guesses as facts. That is why there is a review step.
- The new assistant decides how much it actually stores. The final prompt asks it to report what it could not save.
- Pasting your memory into a new assistant shares it with that vendor. The sensitive screen exists so that this is a choice.

## 12. Build order

**M0. Core.** `types`, `parse`, `serialize`, all fixtures, tests green. `SPEC.md` written. No UI.

**M1. One source, one target.** Screens 0, 1, 2, 3, 4, 6, 7. Prompts A, B, E, F. Persistence and delete. This is a usable product.

**M2. Several sources.** Merge, prompt D, screen 5.

**M3. Polish.** Hebrew UI and RTL, mobile pass, dark mode, Playwright test, deploy, README with a short screen recording.

**M4. Open agents.** A small CLI that reads the memory files of self-hosted agents (start with one, verify its real file layout first) and writes the same format. Optional "self-export" skill that an agent with a terminal can run on its own machine.

## 13. Out of scope for now

- Accounts, cloud storage, sync between devices.
- Calling any LLM API from the app.
- A new protocol. We define a file format and stay compatible with plain Markdown.
- Converting to or from other proposed standards. Revisit after M3 if one gains adoption.
- Chat history. This moves what the assistant knows, not the transcripts.

## 14. Open questions

1. Which assistants appear on screen 1 at launch. Only list ones that were actually tested.
2. Does the gap-check prompt (C) add enough items to justify an extra step? Measure on three assistants before deciding whether it is a default or a link.
3. Does prompt D return clean output across assistants? Test before building screen 5.
4. How well does the import actually stick? Run prompts E and F on two assistants, then ask the new assistant a week later what it knows.
5. Check that the `agent-moving-day` name is free on GitHub and npm, and pick a domain.

## 15. Starting in Claude Code

Put this file at the root of an empty repo and start with:

```
Read PLAN.md. Build milestone M0 only: the core package,
fixtures and tests. Ask me before making any decision the
plan does not cover.
```
