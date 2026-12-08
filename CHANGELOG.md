# Changelog

All notable changes to this project are written here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Unreleased

## 0.5.0 - 2026-12-08

### Added

- **A short vertical video** (30 seconds, 1080 by 1920, with sound) in
  `docs/video/`, made by `npm run video` from the real app.
- **Real assistant icons.** Each assistant chip shows the product's own icon,
  taken from its official site. Sources are listed in `design/agent-icons/`.
  An assistant without an icon falls back to a two-letter monogram.

### Changed

- The project moved to `github.com/shlezz/agent-moving-day`, and the app is
  now served from `shlezz.github.io/agent-moving-day`.
- The copyright lines name the maintainer.
- The README now says plainly what has been tried against real assistants
  and what has not: an earlier export prompt on two assistants, and nothing
  yet for the current export prompt or the import prompts.
- **Licensing.** The app (interface, design, illustration and tooling) is now
  under the PolyForm Noncommercial License 1.0.0: free to use, study, change
  and share for non-commercial purposes, not to be sold or used commercially.
  The file format (`SPEC.md`), the prompts and `core/` stay under MIT, so
  anyone can implement the format. Versions up to 0.4.0 were released under
  MIT and remain available under it. See `LICENSING.md`.

## 0.4.0 - 2026-12-06

### Added

- **Skills and workflows.** A new eleventh section in the format (v0.4). The
  export prompt (v4) asks for custom skills and saved workflows; Review groups
  the steps under each skill; the import prompts ask the new assistant which
  skills it can actually carry out.
- **"Desert Futurism" design.** A warm retro-futurist storybook look with the
  nomad illustration, a new palette, softer shapes and a paper grain. The dark
  theme is the same palette after sunset.
- **Step indicator.** Names every step and marks the current one. Finished
  steps can be clicked to go back.
- **Start over** in the header on every screen, with a confirmation.
- **Assistant badges.** A two-letter monogram on each assistant chip.
- A lighter voice on the start and finish screens.
- Community files: contributing guide, code of conduct, security policy,
  issue and pull request templates, architecture notes.

### Changed

- The same step under two different skills or projects is no longer folded as
  a duplicate when exports are merged.
- "Bring back all guesses" leaves guesses marked "maybe someone else's"
  switched off.
- The catch-all "Other" section moved from 11 to 12. Files written in v0.3,
  including `## 11. Other`, still read correctly.
- The test runner was upgraded to clear its security advisories.

### Removed

- The language switch in the header. The Hebrew interface is still built and
  reachable at `/he/`.
- The notes saying which assistants were or were not tested.

## 0.3.0 - 2026-12-04

First public version.

- The eight-screen move: Start, Where from, Export, Review, Sensitive,
  Overlaps, Where to, Finish.
- `core/`: a tolerant parser, serialiser, merge and reconcile for memory file
  format v0.3, with a synthetic fixture for every known deviation.
- Six prompts as plain text files.
- English and Hebrew, light and dark, phone layout, keyboard flow.
- A command-line tool that reads Claude Code's memory files directly.
- Unit tests, browser tests including WCAG AA checks on every screen, CI, and
  deployment to GitHub Pages.
