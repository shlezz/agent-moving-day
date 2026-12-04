---
name: prefers-pnpm
description: Use pnpm, never npm, in this repository
metadata:
  node_type: memory
  type: feedback
  originSessionId: 00000000-0000-0000-0000-000000000001
  modified: 2026-10-02T09:14:00.000Z
---

Use pnpm for every install and script in this repository,
never npm.

**Why:** the lockfile is pnpm's and CI fails on a second lockfile.
**How to apply:** run `pnpm install` and `pnpm test`.
