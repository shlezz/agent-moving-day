import { describe, expect, it } from "vitest";
import { parse } from "../parse";
import { formatItem, serialize } from "../serialize";
import { fixture, parseFixture } from "./helpers";

const strip = (memory: ReturnType<typeof parse>) =>
  memory.items.map(({ section, project, skill, tag, maybeOther, date, text }) => ({
    section,
    project,
    skill,
    tag,
    maybeOther,
    date,
    text,
  }));

describe("serialize", () => {
  it("writes a clean export back byte for byte", () => {
    const source = fixture("clean.md");
    const memory = parse(source);
    expect(serialize(memory, { includeRemoved: true })).toBe(source);
  });

  it.each(["clean.md", "hebrew-mixed.md", "noisy-v1.md", "people-paragraph.md", "renamed-headings.md", "dates.md", "skills.md"])(
    "round-trips %s",
    (file) => {
      const first = parseFixture(file);
      const second = parse(serialize(first, { includeRemoved: true }));
      expect(strip(second)).toEqual(strip(first));
      expect(second.projects).toEqual(first.projects);
      expect(second.skills).toEqual(first.skills);
      expect(second.agent).toBe(first.agent);
      expect(second.unparsed).toEqual([]);
    },
  );

  it("leaves out items that are switched off", () => {
    const memory = parseFixture("clean.md");
    const text = serialize(memory);
    expect(text).not.toContain("migraines");
    expect(text).not.toContain("Formula 1");
    expect(text).toContain("## 10. Sensitive\nnone");
    expect(parse(text).items).toHaveLength(31);
  });

  it("writes 'none' for empty sections and skips an empty Other", () => {
    const memory = parse("## 1. Profile\n- [stated] I live in Haifa.\n");
    const text = serialize(memory);
    expect(text).toContain("## 9. Rules and boundaries\nnone");
    expect(text).not.toContain("Other");
  });

  it("writes unplaced items under an extra Other heading", () => {
    const memory = parse("## 1. Profile\n- [stated] A\n## Trivia\n- [inferred] B\n");
    const text = serialize(memory);
    expect(text).toContain("## 12. Other\n- [inferred] B");
    expect(parse(text).items.at(-1)!.section).toBe("other");
  });

  it("drops a project heading when none of its items move", () => {
    const memory = parseFixture("clean.md");
    for (const item of memory.items) if (item.project === "Kitchen renovation") item.keep = false;
    const text = serialize(memory);
    expect(text).toContain("### Lumen Desk");
    expect(text).not.toContain("Kitchen renovation");
  });

  it("writes skills with their 'when' line and drops a skill with no steps left", () => {
    const memory = parseFixture("skills.md");
    const text = serialize(memory);
    expect(text).toContain("## 11. Skills and workflows\n### Weekly studio report\nwhen: every Friday afternoon\n- [stated] Pull");
    expect(text).toContain("### תזכורת לחשבוניות\nwhen: בכל ראשון לחודש");
    for (const item of memory.items) if (item.skill === "Trip planner") item.keep = false;
    expect(serialize(memory)).not.toContain("Trip planner");
  });

  it("keeps an item on one line and omits the tag when untagged", () => {
    expect(formatItem({ tag: "untagged", maybeOther: false, text: "Figma" })).toBe("- Figma");
    expect(formatItem({ tag: "stated", maybeOther: true, date: "2026-11", text: "line one\nline two" })).toBe(
      "- [stated] [other?] [2026-11] line one line two",
    );
  });

  it("leaves out items whose text was cleared", () => {
    const memory = parse("## 1. Profile\n- [stated] A\n- [stated] B\n");
    memory.items[0].text = "   ";
    expect(parse(serialize(memory)).items.map((i) => i.text)).toEqual(["B"]);
  });
});
