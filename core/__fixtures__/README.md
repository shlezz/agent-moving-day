# Fixtures

Every file here is **synthetic**. They describe an invented person, Tamar Lev,
as two invented assistants ("Juniper" and "Harbor") might report her.

Never commit a real export. Real exports contain family, health and financial
details.

| File | What it exercises |
|---|---|
| `clean.md` | Follows the spec exactly. |
| `header-bullets.md` | Header written as bullets, with bold. |
| `tag-order.md` | Tags in any order. |
| `dates.md` | Partial dates, ranges, missing dates. |
| `status-tags.md` | A `status:` line that carries tags. |
| `people-paragraph.md` | People written as paragraphs with several tags per line. |
| `untagged.md` | Items with no tag at all. |
| `stray-lines.md` | `Health: none` and other leftovers inside a section. |
| `blank-line.md` | An item after a blank line, under the wrong section. |
| `renamed-headings.md` | Renamed, unnumbered and unknown headings. |
| `title-and-notes.md` | A `#` title and free text before section 1. |
| `code-fence.md` | The whole export inside a code fence, inside a chat reply. |
| `skills.md` | Skills and workflows written loosely: an unnumbered heading, a bold skill name, `Trigger:` for `when:`, numbered and untagged steps, a Hebrew skill. |
| `hebrew-mixed.md` | Hebrew and English items, Hebrew headings inside projects. |
| `noisy-v1.md` | A round-1 style export: about 150 items, a long "Possibly missed" tail, almost everything tagged `stated`. |
| `pair-a.md`, `pair-b.md` | Two assistants with little overlap: one exact duplicate, one cross-language duplicate, one conflict on home town. |
| `pair-reconcile-reply.txt` | What an assistant might answer to the reconcile prompt for the pair. |
