import { SECTION_ORDER, sectionHeading } from "./sections";
import { PROJECTS_SECTION, type MemoryExport, type MemoryItem, type SectionId } from "./types";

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
 * Write a memory file in format v0.3. The output parses back to the same
 * items, so `my-memory.md` can be fed to this tool again later.
 */
export function serialize(
  memory: Pick<MemoryExport, "agent" | "exportDate" | "notCovered" | "projects" | "items">,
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
      out.push(...serializeProjects(memory, inSection));
    } else {
      out.push(...inSection.map(formatItem));
    }
  }

  return out.join("\n") + "\n";
}

function serializeProjects(
  memory: Pick<MemoryExport, "projects">,
  items: MemoryItem[],
): string[] {
  const out: string[] = [];

  const loose = items.filter((i) => !i.project);
  out.push(...loose.map(formatItem));

  // Projects in the order they were declared, then any that only items name.
  const names = memory.projects.map((p) => p.name);
  for (const item of items) {
    if (item.project && !names.includes(item.project)) names.push(item.project);
  }

  for (const name of names) {
    const own = items.filter((i) => i.project === name);
    if (own.length === 0) continue;
    if (out.length > 0) out.push("");
    out.push(`### ${name}`);
    const status = memory.projects.find((p) => p.name === name)?.status;
    if (status) out.push(`status: ${status}`);
    out.push(...own.map(formatItem));
  }

  return out;
}

export function isSectionId(value: unknown): value is SectionId {
  return SECTION_ORDER.includes(value as SectionId);
}
