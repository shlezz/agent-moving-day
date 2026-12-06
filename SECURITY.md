# Security

## Reporting a vulnerability

Please report it privately, not in a public issue.

Use GitHub's private reporting: on the repository, open the **Security** tab
and choose **Report a vulnerability**. Describe what you found and how to
reproduce it. Use invented data in any example: never include a real memory
export.

You will get a reply as soon as the maintainer can manage. This is a
volunteer project, so there is no guaranteed response time.

## How the app is meant to be safe

- **No server.** The site is static files. There is no backend, account,
  database or analytics.
- **Nothing is uploaded.** What you paste is parsed in your browser. The app
  makes no network request with it, and never calls an LLM.
- **The browser enforces that.** The page ships a Content Security Policy
  that only allows connections to its own origin. An automated test walks the
  whole flow and fails if any request goes anywhere else.
- **Pasted text is never run.** It is shown as text only.
- **You can delete it.** "Delete everything from this browser" wipes the
  saved state. "Start over" clears the current move.

## Known limits

These are properties of the design, not bugs. They are listed so you can
decide how to use the app.

- **What you paste stays in this browser until you delete it.** It is kept in
  IndexedDB, unencrypted, so a refresh does not lose your work. On a shared
  computer, use "Delete everything from this browser" when you are done.
- **Imported text can carry instructions.** A memory item or a skill step is
  text written by an assistant, and the import prompts tell the new assistant
  to treat rules and skills as instructions from you. If an old assistant's
  memory was poisoned (for example through a shared account), that text would
  be carried across. The Review screen is the safeguard: read what moves.
- **The memory file is shared with the new assistant's vendor** the moment you
  give it to that assistant. The Sensitive screen exists so that this is a
  choice, and everything on it starts switched off.
- **Hosting limits.** On GitHub Pages the site cannot send its own HTTP
  headers, so it can be embedded in another page's frame, and the policy has
  to allow inline scripts. Neither exposes your data.
- **Browser extensions** that can read pages can read this one too.

## Scope

In scope: anything that lets a web page, a pasted export or a crafted memory
file make the app send data somewhere, run code, or misreport what will move.

Out of scope: what a third-party assistant does with the file once you give it
to them.
