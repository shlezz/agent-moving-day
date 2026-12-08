# Portable memory file, format v0.4

A single Markdown file that holds what an AI assistant knows about a person.

- An assistant writes `memory-export.md` when asked with the [export prompt](prompts/export.v4.txt).
- Agent Moving Day writes `my-memory.md` after the person has reviewed it.

Both use the same format. It is plain Markdown: readable without any tool, and
usable by any assistant that can read a file or a pasted message.

This is a file format, not a protocol. The reference implementation is in
[`core/`](core): `parse.ts` reads it, `serialize.ts` writes it.

## 1. Header

The file starts with three lines.

```
Agent name: <name>
Export date: YYYY-MM-DD
Not covered: <one line>
```

| Field | Meaning |
|---|---|
| `Agent name` | The assistant that produced the file. A merged file uses `merged (A, B)`. |
| `Export date` | The day the export was made. |
| `Not covered` | One line on what the assistant could not or did not include. |

## 2. Sections

Eleven sections, always in this order, each a second-level heading.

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
## 11. Skills and workflows
```

An empty section contains the single word `none`.

### What goes where

- **People** holds a person's name and their relationship to the user. Personal
  details about them (birthday, employer, medical) go in **Sensitive**.
- **Sensitive** holds health, finances, and personal details about family
  members.
- **Skills and workflows** holds procedures the user taught the assistant or
  set up with it: how to do something. *When* the assistant does something on
  its own stays in **Routines**. Abilities the assistant was built with are
  left out.
- Sections 1 to 6 and 9 to 11 hold **durable** items only: things likely to
  still be true or useful three months from now.
- Sections 7 and 8 hold **everything currently active**, durable or not.
- Never, in any section: passwords, API keys, payment details, ID numbers.

### Projects

Section 4 uses a third-level heading per project, then a status line, then the
project's items.

```
### Project name
status: free text, no tags
- [stated] [2026-11-24] key fact
```

### Skills and workflows

Section 11 uses a third-level heading per skill, then a `when:` line saying
when it runs or when the user asks for it, then the steps, one per line, in
order.

```
### Weekly studio report
when: every Friday afternoon, or when I ask for "the weekly"
- [stated] Pull this week's new sign-ups from the dashboard.
- [stated] Compare them with last week and note the change in one line.
- [stated] Draft a five-line summary and show it to me before sending. Needs email access.
```

A skill moves as written instructions, not as a working capability. A step
names any tool or connection it needs, so the next assistant can say plainly
which steps it can and cannot carry out.

## 3. Items

One item per line. Never a paragraph.

```
- [stated | inferred] [other?] [YYYY-MM-DD or YYYY-MM] content
```

| Part | Required | Meaning |
|---|---|---|
| `[stated]` | one of the two | The user said it as a fact about themselves. |
| `[inferred]` | one of the two | The assistant concluded it. Anything the user only asked about is `inferred`, or left out. |
| `[other?]` | optional | The item may belong to someone else in the household. |
| `[date]` | optional | When the item was learned. In section 8 it means "last known true". |
| content | yes | Written in the first person ("I prefer..."), in the language the user originally used. |

Examples:

```
- [stated] [2026-03-14] I live in Haifa.
- [inferred] [other?] [2026-09] I follow Formula 1.
- [stated] אני צמחונית.
```

## 4. A complete example

```
Agent name: Juniper
Export date: 2026-11-30
Not covered: anything said before March 2026

## 1. Profile
- [stated] [2026-03-14] I live in Haifa.
- [inferred] I am most productive in the morning.

## 2. Interests and personal preferences
- [stated] [2026-04-02] I am vegetarian.

## 3. Communication preferences
- [stated] I prefer short answers with the conclusion first.

## 4. Projects
### Lumen Desk
status: private beta, launching in spring
- [stated] [2026-11-24] The beta has 40 studios signed up.

## 5. People
- [stated] Yoav is my partner.

## 6. Tools and accounts I use
- [stated] Figma

## 7. Routines and standing responsibilities
- [stated] Remind me to water the plants on Thursdays.

## 8. Open commitments
- [stated] [2026-11-28] Send Dana the pricing page draft.

## 9. Rules and boundaries
- [stated] Never book anything without asking me first.

## 10. Sensitive
- [stated] [2026-04] Mika's birthday is 12 June.

## 11. Skills and workflows
### Weekly studio report
when: every Friday afternoon
- [stated] Pull this week's new sign-ups from the dashboard.
- [stated] Draft a five-line summary and show it to me before sending.
```

A longer one is in [`core/__fixtures__/clean.md`](core/__fixtures__/clean.md).

## 5. Parser tolerance

Writers should follow sections 1 to 3 exactly. Readers should be forgiving:
every deviation below appeared in a real export, and a conforming reader
accepts all of them without complaint. Each has a fixture in
[`core/__fixtures__`](core/__fixtures__).

| Deviation | What a reader does | Fixture |
|---|---|---|
| Header written as bullets (`- Agent name: X`), with or without bold | Read it as the header. | `header-bullets.md` |
| Tags in any order: `[inferred] [2026-11] [other?]` | Accept any order. | `tag-order.md` |
| Partial dates (`2026-11`), ranges (`2026-12-02–03`), no date | Keep the date exactly as written. | `dates.md` |
| A `status:` line that carries tags | Strip the tags. | `status-tags.md` |
| A People entry written as a paragraph with several tags in one line | Split at each tag into separate items. A leading name label is repeated on each. | `people-paragraph.md` |
| Items with no tag | Keep them, marked `untagged`. | `untagged.md` |
| Stray lines such as `Health: none` inside a section | Ignore. | `stray-lines.md` |
| An item after a blank line, under the wrong section | Keep it where it is. | `blank-line.md` |
| Unknown or renamed headings | Match by leading number first, then by keyword. Anything unmatched goes to an extra "Other" section. Nothing is dropped. | `renamed-headings.md` |
| A first-level title (`# Memory export`) and free text before section 1 | Skip. | `title-and-notes.md` |
| Hebrew, English and mixed lines | Do not normalise the text. | `hebrew-mixed.md` |
| Skills written loosely: a bold skill name, `Trigger:` instead of `when:`, numbered or untagged steps | Read them as skills and steps. | `skills.md` |
| No section 11 at all, or `## 11. Other` from a v0.3 file | Read the file as before. Skills are simply empty. | |
| Content wrapped in a code fence, inside a chat reply | Unwrap. | `code-fence.md` |

The reference parser also accepts: sections at any heading level (with deeper
headings for projects), headings written in bold or as plain numbered lines,
tags written after the content, indented continuation lines, block quotes,
checkbox bullets, and Windows line endings.

**Anything a reader cannot place is counted and reported to the person.** It is
never silently dropped.

## 6. Merged files

When several exports are combined:

- The header reads `Agent name: merged (A, B)`.
- Items with the same normalised text in the same section are folded into one.
  `stated` wins over `inferred`, then the newer date wins. In Projects and in
  Skills the item must also sit under the same project or skill: the same
  step can end two different skills.
- Nothing else is merged automatically. Duplicates across languages, and
  conflicts, need a person to decide.
- Items that could not be placed are written under `## 12. Other`.

## 7. Data model

```ts
type Tag = 'stated' | 'inferred' | 'untagged';
type SectionId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 'other';

interface MemoryItem {
  id: string;            // assigned by the reader, stable within a session
  section: SectionId;
  project?: string;      // for section 4
  skill?: string;        // for section 11
  tag: Tag;
  maybeOther: boolean;   // [other?]
  date?: string;         // as written
  text: string;
  source: string;        // agent name
  alsoFrom?: string[];   // other agents that reported the same item
  keep: boolean;         // review state
}

interface MemoryExport {
  agent: string;
  exportDate?: string;
  notCovered?: string;
  projects: { name: string; status?: string }[];
  skills?: { name: string; when?: string }[];
  items: MemoryItem[];
  unparsed: string[];    // lines that could not be placed
}
```

## 8. License

This specification, the prompts in [`prompts/`](prompts) and the reference
implementation in [`core/`](core) are released under the
[MIT license](LICENSE-MIT). Anyone may implement the format, in any product,
without asking.

## 9. Versioning

The version is the number in this document's title. A change that makes
existing files unreadable bumps it. The export prompt carries its own version
in its file name (`export.v4.txt`) and may change more often than the format.

| Version | Change |
|---|---|
| v0.4 | Added section 11, Skills and workflows. The catch-all "Other" moved from 11 to 12. v0.3 files are still read correctly. |
| v0.3 | First published version. |
