import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { MemoryExport, MemoryItem, Project, SectionId, Tag } from "../core/types";
import { defaultKeep } from "../core/parse";

/**
 * Reads Claude Code's file-based memory and writes it in the portable format.
 *
 * Layout, checked against a real installation (December 2026):
 *
 *   ~/.claude/projects/<project-slug>/memory/MEMORY.md     index, one line per memory
 *   ~/.claude/projects/<project-slug>/memory/<name>.md     one fact per file
 *
 * Each fact file has YAML frontmatter with `name`, `description` and a `type`
 * of user | feedback | project | reference. Newer files nest `type` and a
 * `modified` timestamp under `metadata:`; older ones keep `type` at the top
 * level. The body is the fact, optionally followed by `**Why:**` and
 * `**How to apply:**` lines.
 *
 * This is an exact read of what is on disk, not a summary by the assistant.
 * It does not cover CLAUDE.md files or chat history.
 */

export interface MemoryFile {
  name?: string;
  description?: string;
  type?: string;
  modified?: string;
  body: string;
}

/** Where each memory type lands, and how it is tagged. */
const TYPE_MAP: Record<string, { section: SectionId; tag: Tag }> = {
  // "Guidance the user has given on how you should work": the user said it.
  feedback: { section: 9, tag: "stated" },
  // The rest are notes the assistant wrote from what it saw.
  user: { section: 1, tag: "inferred" },
  project: { section: 4, tag: "inferred" },
  reference: { section: 6, tag: "inferred" },
};

const unquote = (value: string) => value.trim().replace(/^(["'])(.*)\1$/, "$2");

/** Parse one memory file: a small YAML subset, then the body. */
export function parseMemoryFile(text: string): MemoryFile {
  const match = text.match(/^﻿?---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { body: text.trim() };

  const fields: Record<string, string> = {};
  let parent = "";
  for (const line of match[1].split(/\r?\n/)) {
    const pair = line.match(/^(\s*)([\w-]+):\s*(.*)$/);
    if (!pair) continue;
    const [, indent, key, value] = pair;
    if (indent === "") {
      parent = value === "" ? key : "";
      if (value !== "") fields[key] = unquote(value);
    } else if (parent) {
      fields[`${parent}.${key}`] = unquote(value);
    }
  }

  return {
    name: fields.name,
    description: fields.description,
    type: fields["metadata.type"] ?? fields.type,
    modified: fields["metadata.modified"] ?? fields.modified,
    body: match[2].trim(),
  };
}

/** The fact itself: the body up to the first `**Why:**`, on one line. */
export function factText(file: MemoryFile): string {
  const fact = file.body.split(/^\*\*(?:Why|How to apply):\*\*/m)[0];
  const oneLine = fact.replace(/\[\[([^\]]+)\]\]/g, "$1").replace(/\s+/g, " ").trim();
  return oneLine || (file.description ?? "").trim();
}

/** `-Users-tamar-code-lumen-desk` becomes `code-lumen-desk`. */
export function projectName(slug: string, home = homedir()): string {
  const encodedHome = home.replace(/[^A-Za-z0-9]/g, "-");
  const rest = slug.startsWith(encodedHome) ? slug.slice(encodedHome.length) : slug;
  return rest.replace(/^-+/, "") || slug;
}

export function defaultProjectsDir(): string {
  const base = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude");
  return join(base, "projects");
}

export interface ReadOptions {
  /** Only read projects whose folder name contains this text. */
  project?: string;
  home?: string;
  today?: string;
}

export function readClaudeCodeMemory(projectsDir: string, options: ReadOptions = {}): MemoryExport {
  if (!existsSync(projectsDir)) {
    throw new Error(`No Claude Code projects folder at ${projectsDir}`);
  }

  const items: MemoryItem[] = [];
  const projects: Project[] = [];
  const unparsed: string[] = [];
  let n = 1;

  const slugs = readdirSync(projectsDir)
    .filter((slug) => !options.project || slug.includes(options.project))
    .sort();

  for (const slug of slugs) {
    const dir = join(projectsDir, slug, "memory");
    if (!existsSync(dir) || !statSync(dir).isDirectory()) continue;
    const name = projectName(slug, options.home);

    const files = readdirSync(dir)
      .filter((f) => f.endsWith(".md") && f !== "MEMORY.md")
      .sort();

    for (const fileName of files) {
      const path = join(dir, fileName);
      const file = parseMemoryFile(readFileSync(path, "utf8"));
      const text = factText(file);
      if (!text) {
        unparsed.push(`${slug}/memory/${fileName}`);
        continue;
      }

      const mapped = TYPE_MAP[file.type ?? ""] ?? { section: "other" as const, tag: "untagged" as const };
      const date = (file.modified ?? statSync(path).mtime.toISOString()).slice(0, 10);
      const inProject = mapped.section === 4;
      if (inProject && !projects.some((p) => p.name === name)) projects.push({ name });

      const item: MemoryItem = {
        id: `C${n++}`,
        section: mapped.section,
        ...(inProject ? { project: name } : {}),
        tag: mapped.tag,
        maybeOther: false,
        date,
        text,
        source: "Claude Code",
        keep: true,
      };
      item.keep = defaultKeep(item);
      items.push(item);
    }
  }

  return {
    agent: "Claude Code",
    exportDate: options.today ?? new Date().toISOString().slice(0, 10),
    notCovered: "CLAUDE.md files and chat history",
    projects,
    skills: [],
    items,
    unparsed,
  };
}
