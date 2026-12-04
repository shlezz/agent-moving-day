import { matchSection, matchSectionByKeyword, SECTIONS } from "./sections";
import {
  PROJECTS_SECTION,
  SENSITIVE_SECTION,
  SKILLS_SECTION,
  type ExportSummary,
  type MemoryExport,
  type MemoryItem,
  type ParseOptions,
  type Project,
  type SectionId,
  type Skill,
  type Tag,
} from "./types";

/**
 * A tolerant parser for memory exports.
 *
 * Strict in what we ask assistants for, forgiving in what we accept: every
 * deviation listed in SPEC.md ("Parser tolerance") has to parse without
 * complaint. Nothing is dropped silently. A line that cannot be placed ends
 * up in `unparsed` so the app can report it.
 *
 * Item text is never normalised. Hebrew, English and mixed lines come out
 * exactly as they went in, apart from trimmed edges.
 */

// Invisible direction marks that assistants sometimes put around bullets.
const EDGE_MARKS = /^[\s‎‏‪-‮⁦-⁩﻿]+|[\s‎‏‪-‮⁦-⁩﻿]+$/g;

const FENCE = /^(```|~~~)/;
const RULE = /^([-*_=]\s*){3,}$/;
const HEADING = /^(#{1,6})\s*(.+?)\s*#*$/;
const BULLET = /^(?:[-*•·–—+]|\d{1,3}[.)])\s+(.*)$/;
const CHECKBOX = /^\[[ xX]\]\s+/;
const HEADER_FIELD =
  /^[>*\-•\s]*(agent name|assistant name|export date|not covered)\s*\**\s*[:：]\s*(.*)$/i;
const STATUS = /^[>*\-•\s]*status\s*\**\s*[:：]\s*(.*)$/i;
const WHEN = /^[>*\-•\s]*(?:when|trigger|use when|used when|runs)\s*\**\s*[:：]\s*(.*)$/i;
const EMPTY_WORD = /^[(\[]?(none|n\/a|nothing|no items|empty|אין)[)\]]?\.?$/i;
const STRAY_EMPTY =
  /^[>*\-•\s]*[^:：\[\]]{1,40}[:：]\s*\**\s*[(]?(none|n\/a|nothing|no items|אין)[)]?\.?\s*\**$/i;
const LABEL_ONLY = /^[^\[\]]{1,60}[:：]$/;
const BOLD_ONLY = /^(\*\*|__)(.+?)\1:?$/;
const NUMBERED_TITLE = /^(\d{1,2})[.)]\s+(.{1,60}?)[:：]?$/;
const BRACKET = /^[\s*`]*\[([^\[\]\n]{1,40})\][*`]*/;
const TAG_RUN = /(?:\[[^\[\]\n]{1,40}\][ \t]*)+/g;
const DATE_LIKE =
  /^[~≈]?\s*\d{4}(?:[-/.]\d{1,2}){0,2}(?:\s*(?:[–—-]|to)\s*\d{1,4}(?:[-/.]\d{1,2}){0,2})?\s*\??$/i;
const NAME_LABEL = /^([^:：.!?\[\]]{1,40})[:：]\s+\S/;

type Token =
  | { kind: "stated" }
  | { kind: "inferred" }
  | { kind: "other" }
  | { kind: "date"; value: string };

interface Meta {
  tag: Tag;
  maybeOther: boolean;
  date?: string;
}

interface Segment extends Meta {
  text: string;
}

function classify(inner: string): Token | null {
  const raw = inner.trim();
  const t = raw.toLowerCase();
  if (t === "stated") return { kind: "stated" };
  if (t === "inferred") return { kind: "inferred" };
  if (/^other\s*\??$/.test(t)) return { kind: "other" };
  if (DATE_LIKE.test(raw)) return { kind: "date", value: raw };
  return null;
}

function emptyMeta(): Meta {
  return { tag: "untagged", maybeOther: false };
}

function applyToken(meta: Meta, token: Token): void {
  if (token.kind === "stated" || token.kind === "inferred") meta.tag = token.kind;
  else if (token.kind === "other") meta.maybeOther = true;
  else if (meta.date === undefined) meta.date = token.value;
}

/** Read every recognised `[tag]` at the start of a string, in any order. */
function readLeadingTags(input: string): { meta: Meta; rest: string; found: boolean } {
  const meta = emptyMeta();
  let rest = input;
  let found = false;
  for (;;) {
    const m = rest.match(BRACKET);
    if (!m) break;
    const token = classify(m[1]);
    if (!token) break;
    applyToken(meta, token);
    found = true;
    rest = rest.slice(m[0].length);
  }
  if (found) rest = rest.replace(/^\s*[:\-–—]\s+/, "");
  return { meta, rest: tidy(rest), found };
}

interface Run {
  index: number;
  end: number;
  meta: Meta;
}

/** Tag groups inside a line that start a new item: they carry stated/inferred. */
function findTagRuns(text: string): Run[] {
  const runs: Run[] = [];
  for (const m of text.matchAll(TAG_RUN)) {
    const tokens = [...m[0].matchAll(/\[([^\[\]\n]{1,40})\]/g)].map((t) => classify(t[1]));
    if (tokens.some((t) => t === null)) continue;
    if (!tokens.some((t) => t!.kind === "stated" || t!.kind === "inferred")) continue;
    const meta = emptyMeta();
    for (const t of tokens) applyToken(meta, t!);
    runs.push({ index: m.index, end: m.index + m[0].length, meta });
  }
  return runs;
}

function tidy(text: string): string {
  return text.replace(EDGE_MARKS, "");
}

/**
 * Turn one line body into one or more items. Handles tags in any order, a
 * paragraph with several tags inside it, a name label shared by the parts
 * ("Dana: [stated] ... [inferred] ..."), and tags written after the content.
 */
function splitIntoSegments(body: string): Segment[] {
  const lead = readLeadingTags(body);
  const runs = findTagRuns(lead.rest);

  if (runs.length === 0) {
    return lead.rest ? [{ ...lead.meta, text: lead.rest }] : [];
  }

  const rest = lead.rest;
  const segments: Segment[] = [];
  const lastRun = runs[runs.length - 1];
  const tagsTrail = !lead.found && /^[\s.;,]*$/.test(rest.slice(lastRun.end));

  if (tagsTrail) {
    // "My wife is Dana [stated]. She works in design [inferred]."
    let start = 0;
    for (const run of runs) {
      const text = tidy(rest.slice(start, run.index).replace(/^[\s.;,]+/, ""));
      if (text) segments.push({ ...run.meta, text });
      start = run.end;
    }
    return segments;
  }

  const head = tidy(rest.slice(0, runs[0].index));
  let label = "";
  if (lead.found) {
    if (head) segments.push({ ...lead.meta, text: head });
    const named = head.match(NAME_LABEL);
    if (named) label = `${named[1].trim()}: `;
  } else if (/[:：\-–—]$/.test(head)) {
    // "Dana Levi: [stated] my wife. [inferred] works in design."
    label = `${head.replace(/[:：\-–—]$/, "").trim()}: `;
  } else if (head) {
    segments.push({ ...emptyMeta(), text: head });
  }

  runs.forEach((run, i) => {
    const end = i + 1 < runs.length ? runs[i + 1].index : rest.length;
    const text = tidy(rest.slice(run.end, end).replace(/^\s*[:\-–—]\s+/, ""));
    if (text) segments.push({ ...run.meta, text: label + text });
  });

  return segments;
}

function stripTags(text: string): string {
  return text
    .replace(/\[([^\[\]\n]{1,40})\]/g, (whole, inner: string) => (classify(inner) ? "" : whole))
    .replace(/\s{2,}/g, " ")
    .trim();
}

function unwrap(text: string): string {
  return text
    .replace(/^[*_`\s]+|[*_`\s]+$/g, "")
    .replace(/[:：]$/, "")
    .trim();
}

const CANONICAL_TITLES = new Map<string, SectionId>(
  SECTIONS.map((s) => [s.title.toLowerCase(), s.id]),
);

export function parse(input: string, options: ParseOptions = {}): MemoryExport {
  const lines = input.replace(/^﻿/, "").split(/\r\n|\r|\n/);

  let agent: string | undefined;
  let exportDate: string | undefined;
  let notCovered: string | undefined;
  const projects: Project[] = [];
  const skills: Skill[] = [];
  const unparsed: string[] = [];
  const drafts: Omit<MemoryItem, "id" | "source" | "keep">[] = [];

  let section: SectionId | null = null;
  let sectionLevel: number | null = null;
  let project: Project | undefined;
  let skill: Skill | undefined;
  let lastItemLine = false;

  const enterSection = (id: SectionId) => {
    section = id;
    project = undefined;
    skill = undefined;
  };

  // Projects and Skills are the two sections whose items sit under a named
  // sub-heading.
  const isGrouped = () => section === PROJECTS_SECTION || section === SKILLS_SECTION;

  const enterGroup = (name: string) => {
    const clean = unwrap(name);
    if (!clean) return;
    const same = (x: { name: string }) => x.name.toLowerCase() === clean.toLowerCase();
    if (section === PROJECTS_SECTION) {
      const existing = projects.find(same);
      project = existing ?? { name: clean };
      if (!existing) projects.push(project);
    } else if (section === SKILLS_SECTION) {
      const existing = skills.find(same);
      skill = existing ?? { name: clean };
      if (!existing) skills.push(skill);
    }
  };

  const addSegments = (segments: Segment[]) => {
    for (const seg of segments) {
      if (EMPTY_WORD.test(seg.text)) continue;
      drafts.push({
        section: section ?? "other",
        project: section === PROJECTS_SECTION ? project?.name : undefined,
        skill: section === SKILLS_SECTION ? skill?.name : undefined,
        tag: seg.tag,
        maybeOther: seg.maybeOther,
        date: seg.date,
        text: seg.text,
      });
    }
  };

  for (const rawLine of lines) {
    const indented = /^(\s{2,}|\t)/.test(rawLine);
    const line = tidy(rawLine).replace(/^(>\s*)+/, "");

    if (!line) {
      lastItemLine = false;
      continue;
    }
    if (FENCE.test(line) || RULE.test(line)) {
      lastItemLine = false;
      continue;
    }

    // Header fields, as plain lines or bullets, with or without bold.
    const field = line.match(HEADER_FIELD);
    if (field) {
      const key = field[1].toLowerCase();
      const value = unwrap(field[2]);
      if (key === "export date") exportDate ??= value || undefined;
      else if (key === "not covered") notCovered ??= value || undefined;
      else agent ??= value || undefined;
      lastItemLine = false;
      continue;
    }

    // Markdown headings.
    const heading = line.match(HEADING);
    if (heading) {
      lastItemLine = false;
      const level = heading[1].length;
      const text = unwrap(heading[2]);
      const matched = matchSection(text);
      const numbered = /^\d{1,2}\s*[.):\-–—\s]/.test(text);
      const agrees = numbered && matched !== null && matchSectionByKeyword(text) === matched;

      if (sectionLevel === null) {
        // Nothing recognised yet. A first-level heading without a number is
        // the document title ("# Memory export"), whatever words it contains.
        if (matched !== null && (level > 1 || numbered)) {
          sectionLevel = level;
          enterSection(matched);
        }
        continue;
      }

      if (level <= sectionLevel) {
        enterSection(matched ?? "other");
        continue;
      }

      // A deeper heading. Normally a project name or a grouping label, but an
      // export may switch heading levels half way through.
      if (agrees) {
        sectionLevel = level;
        enterSection(matched!);
      } else if (isGrouped()) {
        enterGroup(text);
      }
      continue;
    }

    // Headings written without '#': "**4. Projects**", "4) Projects:".
    const bold = line.match(BOLD_ONLY);
    const plainTitle = unwrap(bold ? bold[2] : line);
    const numberedTitle = plainTitle.match(NUMBERED_TITLE);
    if (numberedTitle && !/\[/.test(plainTitle)) {
      const n = Number(numberedTitle[1]);
      const title = numberedTitle[2];
      // A numbered list item ("4. I run a project called...") is not a heading.
      const looksLikeTitle =
        title.split(/\s+/).length <= 6 && !/^(i|i'm|my|we|our)\b/i.test(title) && !/[.!?]$/.test(title);
      if (n >= 1 && n <= 11 && looksLikeTitle && matchSectionByKeyword(title) === n) {
        sectionLevel ??= 2;
        enterSection(n as SectionId);
        lastItemLine = false;
        continue;
      }
    }
    if (bold) {
      lastItemLine = false;
      const canonical = CANONICAL_TITLES.get(plainTitle.toLowerCase());
      if (canonical !== undefined) {
        sectionLevel ??= 2;
        enterSection(canonical);
      } else if (isGrouped()) {
        enterGroup(plainTitle);
      }
      continue;
    }

    // "status: ..." under a project. Any tags on it are stripped.
    const status = line.match(STATUS);
    if (status && section === PROJECTS_SECTION) {
      const value = stripTags(unwrap(status[1]));
      if (project && value && !project.status) project.status = value;
      lastItemLine = false;
      continue;
    }

    // "when: ..." under a skill: when it runs, or when the user asks for it.
    const when = line.match(WHEN);
    if (when && section === SKILLS_SECTION) {
      const value = stripTags(unwrap(when[1]));
      if (skill && value && !skill.when) skill.when = value;
      lastItemLine = false;
      continue;
    }

    // "Health: none" and similar leftovers.
    if (STRAY_EMPTY.test(line) || EMPTY_WORD.test(line)) {
      lastItemLine = false;
      continue;
    }

    const bullet = line.match(BULLET);
    if (bullet) {
      const body = bullet[1].replace(CHECKBOX, "");
      if (EMPTY_WORD.test(tidy(body))) {
        lastItemLine = false;
        continue;
      }
      const segments = splitIntoSegments(body);
      // Before the first section only tagged bullets count as items. Anything
      // else up there is a free-text note.
      if (section === null && segments.every((s) => s.tag === "untagged")) continue;
      addSegments(segments);
      lastItemLine = segments.length > 0;
      continue;
    }

    // A paragraph that still carries tags: split it into items.
    if (BRACKET.test(line) ? classify(line.match(BRACKET)![1]) !== null : findTagRuns(line).length > 0) {
      const segments = splitIntoSegments(line);
      addSegments(segments);
      lastItemLine = segments.length > 0;
      continue;
    }

    // A wrapped line belonging to the item above.
    if (lastItemLine && indented && drafts.length > 0) {
      drafts[drafts.length - 1].text += ` ${line}`;
      continue;
    }

    lastItemLine = false;

    // Free text before the first section is a note, not a problem.
    if (section === null) continue;

    // "Health:" on its own line is a grouping label.
    if (LABEL_ONLY.test(line)) continue;

    unparsed.push(line);
  }

  const resolvedAgent = agent ?? options.source ?? "Unknown assistant";
  const source = options.source ?? resolvedAgent;
  const prefix = options.idPrefix ?? "M";
  let n = options.startIndex ?? 1;

  const items: MemoryItem[] = drafts.map((d) => ({
    id: `${prefix}${n++}`,
    section: d.section,
    ...(d.project !== undefined ? { project: d.project } : {}),
    ...(d.skill !== undefined ? { skill: d.skill } : {}),
    tag: d.tag,
    maybeOther: d.maybeOther,
    ...(d.date !== undefined ? { date: d.date } : {}),
    text: d.text,
    source,
    keep: defaultKeep(d),
  }));

  return {
    agent: resolvedAgent,
    ...(exportDate !== undefined ? { exportDate } : {}),
    ...(notCovered !== undefined ? { notCovered } : {}),
    projects,
    skills,
    items,
    unparsed,
  };
}

/**
 * Items that may be someone else's, and everything in Sensitive, start
 * switched off. The user turns them on deliberately.
 */
export function defaultKeep(item: Pick<MemoryItem, "section" | "maybeOther">): boolean {
  return !(item.maybeOther || item.section === SENSITIVE_SECTION);
}

/** Counts for the plain-words report: "Found 55 items in 9 sections." */
export function summarize(memory: Pick<MemoryExport, "items" | "unparsed">): ExportSummary {
  const counts = new Map<SectionId, number>();
  for (const item of memory.items) counts.set(item.section, (counts.get(item.section) ?? 0) + 1);
  return {
    items: memory.items.length,
    sections: counts.size,
    unparsed: memory.unparsed.length,
    bySection: [...counts.entries()].map(([section, count]) => ({ section, count })),
  };
}
