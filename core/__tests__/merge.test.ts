import { describe, expect, it } from "vitest";
import { appendToExport, applyEdits, dateKey, mergeExports, normalizeText } from "../merge";
import { parse } from "../parse";
import { serialize } from "../serialize";
import { parseFixture } from "./helpers";

const a = () => parseFixture("pair-a.md", { idPrefix: "A", source: "Juniper" });
const b = () => parseFixture("pair-b.md", { idPrefix: "B", source: "Harbor" });

describe("mergeExports", () => {
  it("names the merged file after its sources", () => {
    const merged = mergeExports([a(), b()], { today: "2026-12-04" });
    expect(merged.agent).toBe("merged (Juniper, Harbor)");
    expect(merged.sources).toEqual(["Juniper", "Harbor"]);
    expect(merged.exportDate).toBe("2026-12-04");
    expect(merged.notCovered).toBe(
      "Juniper: work topics, I am mostly used for home and family; Harbor: personal and family topics",
    );
  });

  it("keeps a single source's own name", () => {
    const merged = mergeExports([a()]);
    expect(merged.agent).toBe("Juniper");
    expect(merged.exportDate).toBe("2026-11-30");
    expect(merged.notCovered).toBe("work topics, I am mostly used for home and family");
  });

  it("folds the one near-exact duplicate and records both sources", () => {
    const merged = mergeExports([a(), b()]);
    expect(merged.duplicatesFolded).toBe(1);
    expect(merged.items).toHaveLength(a().items.length + b().items.length - 1);
    const calendar = merged.items.filter((i) => normalizeText(i.text) === "google calendar");
    expect(calendar).toHaveLength(1);
    // 'stated' wins over 'inferred'.
    expect(calendar[0]).toMatchObject({ tag: "stated", source: "Juniper", alsoFrom: ["Harbor"] });
  });

  it("never merges a cross-language duplicate or a conflict on its own", () => {
    const merged = mergeExports([a(), b()]);
    const texts = merged.items.map((i) => i.text);
    expect(texts).toContain("I am vegetarian.");
    expect(texts).toContain("אני צמחונית.");
    expect(texts).toContain("I live in Haifa.");
    expect(texts).toContain("I live in Tel Aviv.");
  });

  it("only folds duplicates inside the same section", () => {
    const one = parse("## 1. Profile\n- [stated] Figma\n", { idPrefix: "A", source: "One" });
    const two = parse("## 6. Tools and accounts I use\n- [stated] Figma\n", { idPrefix: "B", source: "Two" });
    expect(mergeExports([one, two]).items).toHaveLength(2);
  });

  it("prefers the newer copy when tags match, and keeps the 'other?' flag", () => {
    const one = parse("## 1. Profile\n- [inferred] [2026-03] I live in Haifa\n", { idPrefix: "A", source: "One" });
    const two = parse("## 1. Profile\n- [inferred] [other?] [2026-09] i live in haifa!\n", { idPrefix: "B", source: "Two" });
    const [item] = mergeExports([one, two]).items;
    expect(item).toMatchObject({ id: "B1", date: "2026-09", maybeOther: true, keep: false, alsoFrom: ["One"] });
  });

  it("unions projects and keeps differing statuses side by side", () => {
    const one = parse("## 4. Projects\n### Lumen Desk\nstatus: beta\n- [stated] A tool.\n", { idPrefix: "A", source: "One" });
    const two = parse("## 4. Projects\n### lumen desk\nstatus: launched\n- [stated] Has 40 studios.\n", { idPrefix: "B", source: "Two" });
    const merged = mergeExports([one, two]);
    expect(merged.projects).toEqual([{ name: "Lumen Desk", status: "beta / launched" }]);
    expect(merged.items.map((i) => i.project)).toEqual(["Lumen Desk", "Lumen Desk"]);
  });

  it("unions skills by name and never folds the same step across two skills", () => {
    const one = parseFixture("skills.md", { idPrefix: "A", source: "One" });
    const two = parse(
      "## 11. Skills and workflows\n### trip planner\nwhen: before holidays\n- [stated] Ask me for dates and budget first.\n- [stated] Check the school calendar.\n",
      { idPrefix: "B", source: "Two" },
    );
    const merged = mergeExports([one, two]);
    expect(merged.skills!.map((s) => s.name)).toEqual(["Weekly studio report", "Trip planner", "תזכורת לחשבוניות"]);
    // The first "when" seen is kept.
    expect(merged.skills![1].when).toBe('I say "plan a trip"');
    // "Send me the result." ends two different skills, so both copies stay.
    expect(merged.items.filter((i) => i.text === "Send me the result.")).toHaveLength(2);
    // The same step of the same skill, from two assistants, is folded.
    const ask = merged.items.filter((i) => i.text === "Ask me for dates and budget first.");
    expect(ask).toHaveLength(1);
    expect(ask[0]).toMatchObject({ skill: "Trip planner", alsoFrom: ["Two"] });
    expect(merged.items.find((i) => i.text === "Check the school calendar.")!.skill).toBe("Trip planner");
  });

  it("produces a file that parses back with the merged header", () => {
    const merged = mergeExports([a(), b()], { today: "2026-12-04" });
    const again = parse(serialize(merged));
    expect(again.agent).toBe("merged (Juniper, Harbor)");
    expect(again.items).toHaveLength(merged.items.filter((i) => i.keep).length);
  });
});

describe("appendToExport", () => {
  it("adds a gap-check reply to a loaded export", () => {
    const base = parseFixture("clean.md", { idPrefix: "A" });
    const extra = parse("## 2. Interests and personal preferences\n- [stated] I like jazz.\n", {
      idPrefix: "A",
      startIndex: base.items.length + 1,
      source: "Juniper",
    });
    const combined = appendToExport(base, extra);
    expect(combined.items).toHaveLength(37);
    expect(combined.items.at(-1)).toMatchObject({ id: "A37", section: 2, text: "I like jazz." });
    expect(combined.agent).toBe("Juniper");
  });

  it("replaces the unparsed lines when the paste is a fix-up", () => {
    const base = parse("## 1. Profile\n- [stated] A\nsome prose\n");
    const fix = parse("## 1. Profile\n- [inferred] Some prose, rewritten.\n", { startIndex: 2 });
    expect(appendToExport(base, fix, { replaceUnparsed: true }).unparsed).toEqual([]);
    expect(appendToExport(base, fix).unparsed).toEqual(["some prose"]);
  });
});

describe("helpers", () => {
  it("normalises text for comparison only", () => {
    expect(normalizeText("  Google   Calendar. ")).toBe("google calendar");
    expect(normalizeText("אני צמחונית!")).toBe("אני צמחונית");
  });

  it("orders dates as written", () => {
    expect(dateKey("2026-11")).toBeLessThan(dateKey("2026-11-24")!);
    expect(dateKey("2026-12-02–03")).toBe(20261202);
    expect(dateKey(undefined)).toBeNull();
    expect(dateKey("last week")).toBeNull();
  });

  it("applies review edits without touching the parsed items", () => {
    const base = parse("## 1. Profile\n- [stated] A\n- [stated] B\n");
    const edited = applyEdits(base.items, { M1: { keep: false }, M2: { text: "B, edited" } });
    expect(edited.map((i) => [i.keep, i.text])).toEqual([
      [false, "A"],
      [true, "B, edited"],
    ]);
    expect(base.items[0].keep).toBe(true);
  });
});
