/**
 * Prompt templates live as plain text in /prompts so they can be improved by
 * pull request. This module only fills in the `{{placeholders}}`.
 */

export type PromptName =
  | "export"
  | "fixup"
  | "gapcheck"
  | "reconcile"
  | "importDryRun"
  | "importCommit";

/** File name of each prompt inside /prompts. */
export const PROMPT_FILES: Record<PromptName, string> = {
  export: "export.v4.txt",
  fixup: "fixup.txt",
  gapcheck: "gapcheck.txt",
  reconcile: "reconcile.txt",
  importDryRun: "import-dryrun.txt",
  importCommit: "import-commit.txt",
};

export type Prompts = Record<PromptName, string>;

/**
 * Replace `{{name}}` placeholders. A placeholder with no value is removed
 * together with its line when it stands alone, so optional blocks leave no
 * blank gap behind.
 */
export function fillPrompt(template: string, values: Record<string, string | number | undefined> = {}): string {
  const filled = template
    .split("\n")
    .flatMap((line) => {
      const only = line.trim().match(/^\{\{\s*(\w+)\s*\}\}$/);
      if (only) {
        const value = values[only[1]];
        return value === undefined || value === "" ? [] : [String(value)];
      }
      return [line.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key: string) => String(values[key] ?? ""))];
    })
    .join("\n");
  return filled.replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

/** The `{{unparsed_lines}}` block of the fix-up prompt. */
export function formatUnparsedLines(lines: string[]): string {
  return lines.map((l) => `> ${l}`).join("\n");
}
