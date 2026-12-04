import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PROMPT_FILES, type PromptName, type Prompts } from "@/core/prompts";

export interface AppContent {
  prompts: Prompts;
  /** Extra paragraph for the import prompt when overlaps were not sorted out. */
  overlapNote: string;
}

/**
 * Read the prompt text files at build time. They live in /prompts as plain
 * text so they can be improved by pull request, and are baked into the page.
 */
export function loadContent(): AppContent {
  const read = (file: string) => readFileSync(join(process.cwd(), "prompts", file), "utf8");
  const prompts = Object.fromEntries(
    (Object.keys(PROMPT_FILES) as PromptName[]).map((name) => [name, read(PROMPT_FILES[name])]),
  ) as Prompts;
  return { prompts, overlapNote: read("import-overlap-note.txt").trim() };
}
