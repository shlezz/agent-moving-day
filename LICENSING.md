# Licensing

This repository uses two licenses. Which one applies depends on the folder.

| What | License | In plain words |
|---|---|---|
| `SPEC.md`, `prompts/`, `core/` | [MIT](LICENSE-MIT) | The file format, the prompts and the parser. Anyone may use them for anything, including in commercial products. They are meant to be adopted. |
| Everything else: `app/`, `cli/`, `agents/`, `design/`, `public/`, `docs/`, `e2e/`, `scripts/` | [PolyForm Noncommercial 1.0.0](LICENSE) | The app itself: its interface, design, illustration and tooling. You may use, study, change and share it for any non-commercial purpose. You may not sell it or use it commercially. |

## Why two

The point of the project is that your memory is yours and can move. A format
only works if other tools can read and write it, so the format and the code
that implements it are as permissive as possible.

The app is a finished product with its own design. It is free to use, and its
source is open to read, check and improve. It is not free to repackage and
sell.

## What "non-commercial" allows

The license spells this out. Roughly: personal use, hobby projects, research,
teaching, and use by charities, schools, public research bodies and government
bodies are all fine. Using the app's code in something you sell, or inside a
business as part of making money, is not.

Using the hosted app to move your own memory is simply using it. Nobody needs
a license for that.

## Earlier versions

Versions published before 8 December 2026 (up to and including 0.4.0) were
released under the MIT license. That grant is not withdrawn: anyone who has a
copy of those versions may keep using it under MIT. The terms above apply from
version 0.5.0 on.

## Contributions

A contribution is licensed under the license of the files it changes: MIT for
`SPEC.md`, `prompts/` and `core/`, PolyForm Noncommercial for the rest.

## Other people's work

- The typefaces (Fraunces, Frank Ruhl Libre, Assistant, IBM Plex Mono) are
  under the SIL Open Font License and are downloaded at build time.
- Dependencies keep their own licenses.
- The names and icons of AI assistants (in `design/agent-icons/` and
  `public/agents/`) are trademarks and property of their owners. They are
  shown only to identify each product, and neither license above covers them.

## Who holds the copyright

Nadav Shlezinger, together with the people who have contributed. Each
contribution stays its author's, licensed as described above.

## Commercial use

If you want to use the app commercially, open an issue to ask.

This file is a summary to help people find their way. The license texts are
what count.
