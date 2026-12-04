import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "../../core/parse";
import { serialize } from "../../core/serialize";
import { factText, parseMemoryFile, projectName, readClaudeCodeMemory } from "../claude-code";

const dir = join(__dirname, "..", "__fixtures__", "claude-code", "projects");
const read = (project?: string) => readClaudeCodeMemory(dir, { home: "/Users/tamar", today: "2026-12-04", project });

describe("Claude Code memory files", () => {
  it("reads nested and top-level frontmatter", () => {
    const nested = parseMemoryFile(
      "---\nname: a\ndescription: d\nmetadata:\n  type: feedback\n  modified: \"2026-10-02T09:14:00.000Z\"\n---\n\nBody.\n",
    );
    expect(nested).toMatchObject({ name: "a", type: "feedback", modified: "2026-10-02T09:14:00.000Z", body: "Body." });
    expect(parseMemoryFile("---\nname: a\ntype: user\n---\nBody.").type).toBe("user");
    expect(parseMemoryFile("No frontmatter.")).toEqual({ body: "No frontmatter." });
  });

  it("takes the fact and leaves out the why and how", () => {
    const file = parseMemoryFile("---\nname: a\n---\nUse pnpm,\nnever npm. See [[lockfile]].\n\n**Why:** CI.\n**How to apply:** always.");
    expect(factText(file)).toBe("Use pnpm, never npm. See lockfile.");
    expect(factText({ description: "Fallback", body: "" })).toBe("Fallback");
  });

  it("names a project after its folder, without the home directory", () => {
    expect(projectName("-Users-tamar-code-lumen-desk", "/Users/tamar")).toBe("code-lumen-desk");
    expect(projectName("something-else", "/Users/tamar")).toBe("something-else");
  });

  it("maps each memory type to a section and a tag", () => {
    const memory = read();
    expect(memory.agent).toBe("Claude Code");
    expect(memory.items.map((i) => [i.section, i.tag, i.date, i.text])).toEqual([
      [4, "inferred", "2026-11-24", "The private beta launches in spring, with 40 studios signed up so far."],
      [9, "stated", "2026-10-02", "Use pnpm for every install and script in this repository, never npm."],
      [6, "inferred", expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), "Metrics live on the staging dashboard"],
      [1, "inferred", expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), "Tamar is a product designer who also writes front-end code."],
      ["other", "untagged", expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), "A note with no frontmatter at all."],
    ]);
    expect(memory.projects).toEqual([{ name: "code-lumen-desk" }]);
    expect(memory.items[0].project).toBe("code-lumen-desk");
    expect(memory.unparsed).toEqual([]);
  });

  it("can be limited to one project", () => {
    expect(read("notes").items).toHaveLength(2);
  });

  it("writes a file the parser reads back", () => {
    const memory = read();
    const again = parse(serialize(memory, { includeRemoved: true }));
    expect(again.agent).toBe("Claude Code");
    expect(again.items.map((i) => i.text)).toEqual(
      [...memory.items].sort((a, b) => order(a.section) - order(b.section)).map((i) => i.text),
    );
    expect(again.unparsed).toEqual([]);
  });

  it("says so when the folder is missing", () => {
    expect(() => readClaudeCodeMemory(join(dir, "nope"))).toThrow(/No Claude Code projects folder/);
  });
});

const order = (section: number | "other") => (section === "other" ? 99 : section);
