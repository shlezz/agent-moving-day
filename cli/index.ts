#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import { summarize } from "../core/parse";
import { serialize } from "../core/serialize";
import { defaultProjectsDir, readClaudeCodeMemory } from "./claude-code";

const HELP = `agent-moving-day: read a self-hosted agent's memory files directly

Usage
  npm run cli -- claude-code [options]

Options
  --dir <path>       Projects folder to read (default: ~/.claude/projects,
                     or $CLAUDE_CONFIG_DIR/projects)
  --project <text>   Only read projects whose folder name contains this text
  --out <file>       Write to a file instead of printing (e.g. memory-export.md)
  --help             Show this help

The output is a memory file in format v0.3. Drop it into the web app to
review it before giving it to another assistant. Nothing is sent anywhere.
`;

function main(argv: string[]): number {
  const [agent, ...rest] = argv;
  const flags: Record<string, string> = {};
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (!arg.startsWith("--")) continue;
    const key = arg.slice(2);
    if (key === "help") flags.help = "1";
    else flags[key] = rest[++i] ?? "";
  }

  if (!agent || agent === "--help" || agent === "help" || flags.help) {
    process.stdout.write(HELP);
    return 0;
  }

  if (agent !== "claude-code") {
    process.stderr.write(
      `"${agent}" is not supported yet. Only agents whose file layout has been verified are read directly: claude-code.\n` +
        `For anything else, use the export prompt in the web app.\n`,
    );
    return 1;
  }

  try {
    const memory = readClaudeCodeMemory(flags.dir || defaultProjectsDir(), { project: flags.project });
    if (memory.items.length === 0) {
      process.stderr.write("No memory files found. Claude Code only writes them once it has something to remember.\n");
      return 1;
    }
    const text = serialize(memory, { includeRemoved: true });
    const summary = summarize(memory);

    if (flags.out) {
      writeFileSync(flags.out, text, "utf8");
      process.stderr.write(`Wrote ${summary.items} items in ${summary.sections} sections to ${flags.out}\n`);
    } else {
      process.stdout.write(text);
      process.stderr.write(`\n${summary.items} items in ${summary.sections} sections.\n`);
    }
    if (memory.unparsed.length > 0) {
      process.stderr.write(`${memory.unparsed.length} files had no readable fact and were skipped:\n`);
      for (const file of memory.unparsed) process.stderr.write(`  ${file}\n`);
    }
    return 0;
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    return 1;
  }
}

process.exitCode = main(process.argv.slice(2));
