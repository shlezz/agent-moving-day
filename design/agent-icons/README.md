# Assistant icons

These are the products' own icons, shown in the app only so that people can
recognise the assistant they use. They are trademarks and property of their
owners. They are **not** covered by this repository's licenses, and this
project is not affiliated with or endorsed by any of these companies.

If you are an owner and want one removed or changed, open an issue.

| File | Product | Taken from |
|---|---|---|
| `dot.svg` | dots (OpenAI) | The mark on `openai.com/dots/` |
| `chatgpt.png` | ChatGPT (OpenAI) | The site icon of `chatgpt.com` |
| `codex.png` | Codex (OpenAI) | The app icon on `openai.com/codex/` |
| `instinct.png` | Instinct | The site icon of `instinct.com` |
| `claude.svg` | Claude (Anthropic) | The site icon of `claude.ai` |
| `claude-code.svg` | Claude Code (Anthropic) | The Simple Icons collection (`claudecode`), shown in Claude's orange |
| `gemini.png` | Gemini (Google) | The site icon of `gemini.google.com` |
| `muse.svg` | Muse (Meta) | The site icon of `muse.ai` |
| `grokbot.svg` | Grok Bot (xAI) | The site icon of `grok.com` |
| `hermes.png` | Hermes Agent (Nous Research) | The site icon of `hermes-agent.nousresearch.com` |
| `openclaw.svg` | OpenClaw | The site icon of `openclaw.ai` |

`node scripts/agent-icons.mjs` turns them into the small round tiles in
`public/agents/`.

To add one: save the product's own icon here under the assistant's id, add a
row above saying where it came from, add it to the list in the script, and set
`"icon"` for that assistant in `agents/agents.json`.
