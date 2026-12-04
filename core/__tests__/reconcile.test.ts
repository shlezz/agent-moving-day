import { describe, expect, it } from "vitest";
import { mergeExports } from "../merge";
import { parse } from "../parse";
import { fillPrompt, formatUnparsedLines } from "../prompts";
import { formatItemsWithIds, pairKey, parseReconcileReply, suggestKeep } from "../reconcile";
import { fixture, parseFixture, prompt } from "./helpers";

const merged = () =>
  mergeExports([
    parseFixture("pair-a.md", { idPrefix: "A", source: "Juniper" }),
    parseFixture("pair-b.md", { idPrefix: "B", source: "Harbor" }),
  ]);

describe("parseReconcileReply", () => {
  it("reads duplicates and conflicts and ignores everything else", () => {
    const ids = merged().items.map((i) => i.id);
    const result = parseReconcileReply(fixture("pair-reconcile-reply.txt"), ids);
    expect(result.pairs).toEqual([
      { kind: "duplicate", a: "A4", b: "B4" },
      { kind: "conflict", a: "A2", b: "B2", note: "home city differs" },
      { kind: "duplicate", a: "A3", b: "B3" },
    ]);
    // One unknown id and one line with a single id.
    expect(result.ignored).toBe(2);
  });

  it("points at the items a person would expect", () => {
    const items = new Map(merged().items.map((i) => [i.id, i.text]));
    expect(items.get("A4")).toBe("I am vegetarian.");
    expect(items.get("B4")).toBe("אני צמחונית.");
    expect(items.get("A2")).toBe("I live in Haifa.");
    expect(items.get("B2")).toBe("I live in Tel Aviv.");
  });

  it("tolerates decoration, casing, numbering and repeated pairs", () => {
    const reply = [
      "```",
      "1. duplicate: a1, b2",
      "**CONFLICT** <A3> and [B4] — city differs",
      "Duplicates A1 & B2",
      "CONFLICT B4 A3 | repeated the other way round",
      "CONFLICT A1 A1 | same id twice",
      "```",
    ].join("\n");
    const result = parseReconcileReply(reply, ["A1", "A3", "B2", "B4"]);
    expect(result.pairs).toEqual([
      { kind: "duplicate", a: "A1", b: "B2" },
      { kind: "conflict", a: "A3", b: "B4", note: "city differs" },
    ]);
    expect(result.ignored).toBe(1);
  });

  it("finds nothing in 'none' or in chatter", () => {
    expect(parseReconcileReply("none", ["A1"]).pairs).toEqual([]);
    expect(parseReconcileReply("I found no duplicates or conflicts.", ["A1"])).toEqual({ pairs: [], ignored: 0 });
  });

  it("builds an order-independent pair key", () => {
    expect(pairKey("B2", "A1")).toBe(pairKey("A1", "B2"));
  });
});

describe("suggestKeep", () => {
  const item = (line: string, prefix: string) => parse(`## 1. Profile\n${line}\n`, { idPrefix: prefix }).items[0];

  it("suggests stated over inferred", () => {
    expect(suggestKeep(item("- [stated] [2026-03] I live in Haifa.", "A"), item("- [inferred] [2026-10] I live in Tel Aviv.", "B"))).toBe("a");
    expect(suggestKeep(item("- [inferred] x", "A"), item("- [stated] y", "B"))).toBe("b");
  });

  it("then newer over older", () => {
    expect(suggestKeep(item("- [stated] [2026-03] x", "A"), item("- [stated] [2026-10] y", "B"))).toBe("b");
  });

  it("suggests nothing when there is no basis", () => {
    expect(suggestKeep(item("- [stated] x", "A"), item("- [stated] y", "B"))).toBeNull();
    expect(suggestKeep(item("- x", "A"), item("- [inferred] y", "B"))).toBeNull();
  });
});

describe("prompts", () => {
  it("fills the reconcile prompt with ids, sections and items", () => {
    const m = merged();
    const text = fillPrompt(prompt("reconcile.txt"), { n: 2, items_with_ids: formatItemsWithIds(m.items) });
    expect(text).toContain("from 2 different");
    expect(text).toContain("A2 | Profile | I live in Haifa.");
    expect(text).toContain("B4 | Interests and personal preferences | אני צמחונית.");
    expect(text).not.toContain("{{");
  });

  it("fills the fix-up prompt with the lines that failed", () => {
    const text = fillPrompt(prompt("fixup.txt"), { unparsed_lines: formatUnparsedLines(["one", "two"]) });
    expect(text).toContain("> one\n> two");
  });

  it("drops an optional block cleanly when it has no value", () => {
    const without = fillPrompt(prompt("import-dryrun.txt"), {});
    expect(without).not.toContain("{{");
    expect(without.endsWith("before saving anything.\n")).toBe(true);
    const withNote = fillPrompt(prompt("import-dryrun.txt"), { overlap_note: prompt("import-overlap-note.txt").trim() });
    expect(withNote).toContain("show me both and ask");
  });

  it("writes the export date into the final prompt", () => {
    expect(fillPrompt(prompt("import-commit.txt"), { export_date: "2026-12-04" })).toContain("snapshot from\n  2026-12-04:");
  });

  it("leaves the export prompt untouched", () => {
    const raw = prompt("export.v4.txt");
    expect(fillPrompt(raw)).toBe(raw);
  });
});
