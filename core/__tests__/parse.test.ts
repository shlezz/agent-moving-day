import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parse, summarize } from "../parse";
import { fixture, parseFixture, texts } from "./helpers";

describe("clean export", () => {
  const memory = parseFixture("clean.md");

  it("reads the header", () => {
    expect(memory.agent).toBe("Juniper");
    expect(memory.exportDate).toBe("2026-11-30");
    expect(memory.notCovered).toBe("anything said before March 2026");
  });

  it("finds every item in every section", () => {
    const summary = summarize(memory);
    expect(summary.items).toBe(36);
    expect(summary.sections).toBe(11);
    expect(summary.unparsed).toBe(0);
  });

  it("reads tags, the other flag and dates", () => {
    const f1 = memory.items.find((i) => i.text === "I follow Formula 1.")!;
    expect(f1).toMatchObject({ section: 2, tag: "inferred", maybeOther: true, date: "2026-09" });
    const name = memory.items[0];
    expect(name).toMatchObject({ section: 1, tag: "stated", maybeOther: false, date: "2026-03-14" });
  });

  it("groups project items under their project and reads the status", () => {
    expect(memory.projects).toEqual([
      { name: "Lumen Desk", status: "private beta, launching in spring" },
      { name: "Kitchen renovation", status: "waiting for the contractor's quote" },
    ]);
    const lumen = memory.items.filter((i) => i.project === "Lumen Desk");
    expect(lumen).toHaveLength(3);
    expect(memory.items.filter((i) => i.project === "Kitchen renovation")).toHaveLength(2);
  });

  it("reads a skill, its 'when' line and its steps", () => {
    expect(memory.skills).toEqual([
      { name: "Weekly studio report", when: 'every Friday afternoon, or when I ask for "the weekly"' },
    ]);
    const steps = memory.items.filter((i) => i.section === 11);
    expect(steps).toHaveLength(3);
    expect(steps.every((i) => i.skill === "Weekly studio report" && i.keep)).toBe(true);
    expect(steps[0]).toMatchObject({ tag: "stated", date: "2026-08-10" });
  });

  it("switches off sensitive items and items that may be someone else's", () => {
    for (const item of memory.items) {
      expect(item.keep).toBe(!(item.section === 10 || item.maybeOther));
    }
    expect(memory.items.filter((i) => !i.keep)).toHaveLength(5);
  });

  it("assigns unique ids and records the source", () => {
    const ids = new Set(memory.items.map((i) => i.id));
    expect(ids.size).toBe(memory.items.length);
    expect(memory.items.every((i) => i.source === "Juniper")).toBe(true);
  });

  it("honours the id prefix, start index and source name", () => {
    const custom = parseFixture("clean.md", { idPrefix: "B", startIndex: 10, source: "My old assistant" });
    expect(custom.items[0].id).toBe("B10");
    expect(custom.items[0].source).toBe("My old assistant");
    expect(custom.agent).toBe("Juniper");
  });
});

describe("parser tolerance", () => {
  it("reads a header written as bullets, with bold", () => {
    const memory = parseFixture("header-bullets.md");
    expect(memory.agent).toBe("Harbor");
    expect(memory.exportDate).toBe("2026-12-01");
    expect(memory.notCovered).toBe("voice notes");
    expect(memory.items).toHaveLength(2);
    expect(memory.unparsed).toEqual([]);
  });

  it("accepts tags in any order", () => {
    const memory = parseFixture("tag-order.md");
    expect(memory.unparsed).toEqual([]);
    expect(memory.items.map((i) => [i.tag, i.maybeOther, i.date ?? null, i.text])).toEqual([
      ["inferred", true, "2026-11", "I follow Formula 1."],
      ["inferred", true, "2026-11", "I collect vinyl records."],
      ["stated", false, "2026-10-05", "I am vegetarian."],
      ["stated", true, null, "I play padel on Fridays."],
      ["stated", false, "2026-09", "I drink my coffee black."],
      ["stated", false, null, "I like hiking in the Galilee."],
    ]);
  });

  it("keeps partial dates, ranges and missing dates as written", () => {
    const memory = parseFixture("dates.md");
    expect(memory.items.map((i) => i.date)).toEqual([
      "2026-11",
      "2026-12-02–03",
      undefined,
      "2026",
      "2026-11-24 to 2026-11-26",
    ]);
    expect(memory.items[1].text).toBe("Prepare slides for the studio visit.");
  });

  it("strips tags from a status line", () => {
    const memory = parseFixture("status-tags.md");
    expect(memory.projects).toEqual([
      { name: "Lumen Desk", status: "private beta, launching in spring" },
      { name: "Garden shed", status: "on hold until March" },
    ]);
    expect(texts(memory)).toEqual(["The beta has 40 studios signed up.", "I want to build it myself."]);
  });

  it("splits a People paragraph at each tag", () => {
    const memory = parseFixture("people-paragraph.md");
    expect(memory.unparsed).toEqual([]);
    expect(memory.items.map((i) => [i.tag, i.text])).toEqual([
      ["stated", "Dana Shalev: my co-founder at Lumen Desk."],
      ["inferred", "Dana Shalev: she handles engineering."],
      ["inferred", "Dana Shalev: she prefers calls over email."],
      ["stated", "Yoav is my partner."],
      ["inferred", "He cycles on Saturdays."],
      ["stated", "Ruth: my mother."],
      ["inferred", "Ruth: lives near Nahariya."],
      ["stated", "Mika is my daughter"],
      ["inferred", "She is in fourth grade"],
    ]);
    expect(memory.items[1].date).toBe("2026-10");
    expect(memory.items[4].maybeOther).toBe(true);
    expect(memory.items.every((i) => i.section === 5)).toBe(true);
  });

  it("keeps items with no tag and marks them untagged", () => {
    const memory = parseFixture("untagged.md");
    expect(memory.items.map((i) => [i.tag, i.date ?? null, i.text])).toEqual([
      ["untagged", null, "Figma"],
      ["untagged", null, "Linear"],
      ["untagged", "2026-08", "Notion"],
      ["stated", null, "Google Calendar"],
    ]);
    expect(memory.items.every((i) => i.keep)).toBe(true);
  });

  it("ignores stray lines such as 'Health: none'", () => {
    const memory = parseFixture("stray-lines.md");
    expect(memory.unparsed).toEqual([]);
    expect(texts(memory, 10)).toEqual(["I am comparing pension funds."]);
    expect(texts(memory, 9)).toEqual(["Never book anything without asking me first."]);
  });

  it("leaves an item after a blank line in the section it sits under", () => {
    const memory = parseFixture("blank-line.md");
    expect(texts(memory, 6)).toEqual(["Figma", "Remind me to water the plants on Thursdays."]);
    expect(texts(memory, 7)).toEqual([]);
  });

  it("matches headings by number first, then keyword, and never drops the rest", () => {
    const memory = parseFixture("renamed-headings.md");
    expect(memory.unparsed).toEqual([]);
    expect(memory.items.map((i) => i.section)).toEqual([1, 2, 3, 5, 6, 8, 10, "other", "other"]);
  });

  it("skips a title line and free-text notes before section 1", () => {
    const memory = parseFixture("title-and-notes.md");
    expect(memory.agent).toBe("Harbor");
    expect(memory.notCovered).toBe("chats before 2026");
    expect(memory.unparsed).toEqual([]);
    expect(texts(memory)).toEqual(["I live in Haifa.", "I am vegetarian."]);
  });

  it("reads an export wrapped in a code fence inside a chat reply", () => {
    const memory = parseFixture("code-fence.md");
    expect(memory.agent).toBe("Harbor");
    expect(memory.unparsed).toEqual([]);
    expect(memory.items).toHaveLength(3);
    expect(memory.items[1]).toMatchObject({ tag: "inferred", date: "2026-11", section: 1 });
  });

  it("reads skills and workflows written loosely", () => {
    const memory = parseFixture("skills.md");
    expect(memory.unparsed).toEqual([]);
    expect(memory.skills).toEqual([
      { name: "Weekly studio report", when: "every Friday afternoon" },
      { name: "Trip planner", when: 'I say "plan a trip"' },
      { name: "תזכורת לחשבוניות", when: "בכל ראשון לחודש" },
    ]);
    expect(memory.items.filter((i) => i.section === 11).map((i) => [i.skill, i.tag, i.text])).toEqual([
      ["Weekly studio report", "stated", "Pull this week's new sign-ups from the dashboard."],
      ["Weekly studio report", "stated", "Compare them with last week."],
      ["Weekly studio report", "untagged", "Send me the result."],
      ["Trip planner", "stated", "Ask me for dates and budget first."],
      ["Trip planner", "inferred", "Prefer trains over flights under five hours."],
      ["Trip planner", "stated", "Send me the result."],
      ["תזכורת לחשבוניות", "stated", "לעבור על החשבוניות הפתוחות ולשלוח לי רשימה."],
    ]);
    // A routine is not a skill: section 7 is untouched.
    expect(texts(memory, 7)).toHaveLength(1);
    expect(memory.items.find((i) => i.section === 7)!.skill).toBeUndefined();
  });

  it("still reads '## 11. Other' from files written before skills existed", () => {
    const memory = parse("## 1. Profile\n- [stated] A\n\n## 11. Other\n- [inferred] B\n");
    expect(memory.items.map((i) => i.section)).toEqual([1, "other"]);
    expect(memory.skills).toEqual([]);
  });

  it("does not normalise Hebrew or mixed text", () => {
    const memory = parseFixture("hebrew-mixed.md");
    expect(memory.unparsed).toEqual([]);
    expect(memory.notCovered).toBe("שיחות קוליות");
    expect(texts(memory, 1)).toEqual([
      "אני גרה בחיפה.",
      "I work as a product designer.",
      "אני עובדת הכי טוב בבוקר, especially before 10:00.",
    ]);
    expect(memory.projects).toEqual([
      { name: "שיפוץ המטבח", status: "מחכים להצעת מחיר מהקבלן" },
      { name: "Lumen Desk", status: "private beta" },
    ]);
    expect(memory.items.filter((i) => i.project === "שיפוץ המטבח")).toHaveLength(2);
    // A right-to-left mark before the text is an edge, not content.
    expect(texts(memory, 9)).toEqual(["לא לקבוע שום דבר בלי לשאול אותי קודם."]);
    expect(memory.items.at(-1)).toMatchObject({ section: 10, keep: false });
  });

  it("copes with a round-1 style export", () => {
    const memory = parseFixture("noisy-v1.md");
    const summary = summarize(memory);
    expect(summary.items).toBe(136);
    expect(memory.agent).toBe("Harbor");
    // The long tail of one-off questions is kept, under Other.
    expect(memory.items.filter((i) => i.section === "other")).toHaveLength(46);
    expect(memory.projects.map((p) => p.name)).toEqual(["Lumen Desk", "Kitchen renovation", "Design talk"]);
    expect(memory.projects[0].status).toBe("private beta");
    // Two lines of chatter inside the sections are reported, not dropped.
    expect(memory.unparsed).toEqual([
      "These came up once. I am listing them in case they matter.",
      "Let me know if you want any category expanded.",
    ]);
    const stated = memory.items.filter((i) => i.tag === "stated").length;
    expect(stated / memory.items.length).toBeGreaterThan(0.85);
  });
});

describe("more shapes seen in the wild", () => {
  it("treats '###' sections with deeper project headings correctly", () => {
    const memory = parse(
      [
        "### 3. Communication preferences",
        "- [stated] Short answers.",
        "### 4. Projects",
        "#### Lumen Desk",
        "status: beta",
        "- [stated] A booking tool.",
        "### 5. People",
        "- [stated] Yoav is my partner.",
      ].join("\n"),
    );
    expect(memory.items.map((i) => i.section)).toEqual([3, 4, 5]);
    expect(memory.projects).toEqual([{ name: "Lumen Desk", status: "beta" }]);
    expect(memory.items[1].project).toBe("Lumen Desk");
  });

  it("reads headings written in bold or as numbered lines", () => {
    const memory = parse(
      [
        "**1. Profile**",
        "- [stated] I live in Haifa.",
        "4) Projects:",
        "**Lumen Desk**",
        "status: beta",
        "- [stated] A booking tool.",
        "**People**",
        "- [stated] Yoav is my partner.",
      ].join("\n"),
    );
    expect(memory.items.map((i) => i.section)).toEqual([1, 4, 5]);
    expect(memory.items[1].project).toBe("Lumen Desk");
  });

  it("does not mistake a numbered list item for a heading", () => {
    const memory = parse(["## 1. Profile", "4. I run a project called Lumen Desk.", "5. I know many people."].join("\n"));
    expect(memory.items.map((i) => i.section)).toEqual([1, 1]);
  });

  it("joins an indented wrapped line to the item above", () => {
    const memory = parse(["## 1. Profile", "- [stated] I live in Haifa,", "  near the port."].join("\n"));
    expect(texts(memory)).toEqual(["I live in Haifa, near the port."]);
  });

  it("handles Windows line endings, block quotes and checkboxes", () => {
    const memory = parse("## 8. Open commitments\r\n> - [ ] [stated] [2026-11-28] Send the draft.\r\n- [x] Book the dentist.\r\n");
    expect(memory.items.map((i) => [i.tag, i.date ?? null, i.text])).toEqual([
      ["stated", "2026-11-28", "Send the draft."],
      ["untagged", null, "Book the dentist."],
    ]);
  });

  it("reports prose inside a section as unparsed", () => {
    const memory = parse(["## 1. Profile", "- [stated] I live in Haifa.", "", "I think you also like tea but I am not sure."].join("\n"));
    expect(memory.items).toHaveLength(1);
    expect(memory.unparsed).toEqual(["I think you also like tea but I am not sure."]);
  });

  it("puts tagged bullets that come before any heading under Other", () => {
    const memory = parse("- [stated] I live in Haifa.\n- just a note\n");
    expect(memory.items.map((i) => [i.section, i.text])).toEqual([["other", "I live in Haifa."]]);
  });

  it("returns an empty export for empty or unrelated input", () => {
    expect(parse("").items).toEqual([]);
    const chat = parse("Sorry, I can't help with that.");
    expect(chat.items).toEqual([]);
    expect(chat.unparsed).toEqual([]);
    expect(chat.agent).toBe("Unknown assistant");
  });

  it("treats a reply of 'nothing missing' as nothing to add", () => {
    const memory = parse("nothing missing");
    expect(memory.items).toEqual([]);
  });
});

describe("every fixture", () => {
  const dir = join(__dirname, "..", "__fixtures__");
  const files = readdirSync(dir).filter((f) => f.endsWith(".md") && f !== "README.md");

  it.each(files)("%s parses and every item has text", (file) => {
    const memory = parse(fixture(file));
    expect(memory.items.length).toBeGreaterThan(0);
    for (const item of memory.items) {
      expect(item.text.trim()).not.toBe("");
      expect(item.text).not.toMatch(/^\[(stated|inferred|other\??)\]/i);
    }
  });
});
