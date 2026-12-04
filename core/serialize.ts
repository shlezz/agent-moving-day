import { SECTION_ORDER, sectionHeading } from "./sections";
import {
  PROJECTS_SECTION,
  SKILLS_SECTION,
  type MemoryExport,
  type MemoryItem,
  type SectionId,
} from "./types";

export interface SerializeOptions {
  /** Write items that are switched off as well. Default: only kept items. */
  includeRemoved?: boolean;
}

/** One item as a single line of the format. */
export function formatItem(item: Pick<MemoryItem, "tag" | "maybeOther" | "date" | "text">): string {
  const parts = ["-"];
  if (item.tag !== "untagged") parts.push(`[${item.tag}]`);
  if (item.maybeOther) parts.push("[other?]");
  if (item.date) parts.push(`[${item.date}]`);
  // One item per line, never a paragraph.
  parts.push(item.text.replace(/\s*[\r\n]+\s*/g, " ").trim());
  return parts.join(" ");
}

/**
 * Write a memory file in format v0.4. The output parses back to the same
 * items, so `my-memory.md` can be fed to this tool again later.
 */
export function serialize(
  memory: Pick<MemoryExport, "agent" | "exportDate" | "notCovered" | "projects" | "skills" | "items">,
  options: SerializeOptions = {},
): string {
  const items = memory.items.filter(
    (i) => (options.includeRemoved || i.keep) && i.text.trim() !== "",
  );

  const out: string[] = [
    `Agent name: ${memory.agent}`,
    `Export date: ${memory.exportDate ?? "unknown"}`,
    `Not covered: ${memory.notCovered ?? "not reported"}`,
  ];

  for (const section of SECTION_ORDER) {
    const inSection = items.filter((i) => i.section === section);
    if (section === "other" && inSection.length === 0) continue;

    out.push("", sectionHeading(section));

    if (inSection.length === 0) {
      out.push("none");
      continue;
    }

    if (section === PROJECTS_SECTION) {
      const groups = memory.projects.map((p) => ({ name: p.name, line: p.status && `status: ${p.status}` }));
      out.push(...serializeGroups(groups, inSection, (i) => i.project));
    } else if (section === SKILLS_SECTION) {
      const groups = (memory.skills ?? []).map((s) => ({ name: s.name, line: s.when && `when: ${s.when}` }));
      out.push(...serializeGroups(groups, inSection, (i) => i.skill));
    } else {
      out.push(...inSection.map(formatItem));
    }
  }

  return out.join("\n") + "\n";
}

/**
 * A section whose items sit under named sub-headings: projects with their
 * status line, skills with their "when" line.
 */
function serializeGroups(
  groups: { name: string; line?: string }[],
  items: MemoryItem[],
  groupOf: (item: MemoryItem) => string | undefined,
): string[] {
  const out: string[] = [];

  out.push(...items.filter((i) => !groupOf(i)).map(formatItem));

  // Groups in the order they were declared, then any that only items name.
  const names = groups.map((g) => g.name);
  for (const item of items) {
    const name = groupOf(item);
    if (name && !names.includes(name)) names.push(name);
  }

  for (const name of names) {
    const own = items.filter((i) => groupOf(i) === name);
    if (own.length === 0) continue;
    if (out.length > 0) out.push("");
    out.push(`### ${name}`);
    const line = groups.find((g) => g.name === name)?.line;
    if (line) out.push(line);
    out.push(...own.map(formatItem));
  }

  return out;
}

export function isSectionId(value: unknown): value is SectionId {
  return SECTION_ORDER.includes(value as SectionId);
}
