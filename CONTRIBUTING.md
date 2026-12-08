# Contributing

Thanks for wanting to help. This is a small project with a narrow job: move
what one AI assistant knows about a person to the next one, calmly, with the
person in control. Contributions that make that job more reliable are the most
useful ones.

## The one hard rule

**Never put a real export in an issue, a pull request, a fixture or a
screenshot.** Real exports contain family, health and financial details. If
the parser trips on your export, reproduce the *shape* with invented content.
Everything in `core/__fixtures__` describes a made-up person, Tamar Lev.

## Getting set up

Requires Node 20 or newer.

```bash
git clone https://github.com/shlezz/agent-moving-day.git
cd agent-moving-day
npm install
npm run dev            # http://localhost:3000
```

## Before you open a pull request

```bash
npm run check          # lint, types, unit tests, build, browser tests
```

| Command | What it runs |
|---|---|
| `npm run lint` | ESLint. |
| `npm run typecheck` | TypeScript, no emit. |
| `npm test` | Unit tests for `core/` and `cli/`. |
| `npm run build` | The static site, into `out/`. |
| `npm run test:e2e` | Playwright against `out/`: both flows, persistence, delete, Hebrew, keyboard, WCAG AA on every screen, and a check that no request leaves the page. Build first. |

CI runs the same things on every pull request.

## Good first contributions

### The parser tripped on an export

1. Add a synthetic file to `core/__fixtures__/` that reproduces the shape.
2. Add a row for it in `core/__fixtures__/README.md`.
3. Add a test in `core/__tests__/parse.test.ts`.
4. Fix `core/parse.ts`. The rule: strict in what we ask for, forgiving in what
   we accept, and nothing is dropped silently.
5. If it is a new kind of deviation, add a row to the tolerance table in
   `SPEC.md`.

### You tested an assistant

Run the prompts for real: the export prompt at least, and ideally the import
and final prompts too. Then update `agents/agents.json`:

- Set `verified` to `true` only if you ran the export prompt against that
  assistant yourself and the app read the result.
- For a new assistant, add its own icon as described in
  `design/agent-icons/README.md`. Without one, the app shows a two-letter
  monogram.
- Write the `tip` from what you observed. Do not guess.
- Say in the pull request which prompt versions you used, how far you got
  (export only, or the whole move), and what the assistant did.

### You improved a prompt

Prompts are plain text in `prompts/`. Please say which assistants you tried
the change on and what got better. A change to what the export prompt asks for
means a new file (`export.v5.txt`) and an update to `core/prompts.ts`.

## How the code is organised

A short tour is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). The short
version:

- `core/` is pure TypeScript with no DOM and no dependencies. It must stay
  that way: other tools reuse it.
- `app/` is the Next.js interface. One component per screen in `app/steps/`.
- The app never calls a server or an LLM. Please do not add network calls,
  analytics, accounts or cookies. A browser test fails if a request leaves the
  page.

## Design

The look is described in the README under "Design". In short:

- One accent, golden ochre, and it means "this moves". Do not use it for
  anything else.
- Terracotta and olive are for shapes and large numerals, never for small
  text: they do not have enough contrast on ivory.
- One primary button per screen. Secondary actions are text links.
- Every screen has to pass the automated WCAG AA checks in both themes.
- Text added to `app/i18n/en.ts` needs its Hebrew twin in `app/i18n/he.ts`.

## Commits and pull requests

- Keep a pull request to one thing.
- Say what changed and why in plain words. Mention anything you did not test.
- Add or update tests with the change.
- Update `CHANGELOG.md` under "Unreleased".

## Licensing of contributions

The repository uses two licenses, explained in [LICENSING.md](LICENSING.md).
A contribution is licensed under the license of the files it changes: MIT for
`SPEC.md`, `prompts/` and `core/`, PolyForm Noncommercial for everything else.

## Reporting a security problem

Please do not open a public issue. See [SECURITY.md](SECURITY.md).
