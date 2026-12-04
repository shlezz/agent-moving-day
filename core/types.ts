/**
 * The data model for a portable memory file (format v0.3).
 * See SPEC.md for the file format itself.
 */

export type Tag = "stated" | "inferred" | "untagged";

/** Sections 1..10 as defined by the format, or 'other' for anything unplaced. */
export type SectionId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | "other";

export const PROJECTS_SECTION = 4 as const;
export const SENSITIVE_SECTION = 10 as const;

export interface MemoryItem {
  /** Assigned by the app, stable within a session. */
  id: string;
  section: SectionId;
  /** Only for section 4: the project sub-heading the item sits under. */
  project?: string;
  tag: Tag;
  /** True when the item carries `[other?]`: it may belong to someone else. */
  maybeOther: boolean;
  /** The date exactly as written: `2026-11-24`, `2026-11`, `2026-12-02–03`. */
  date?: string;
  text: string;
  /** Name of the assistant this item came from. */
  source: string;
  /** Other assistants that reported the same item (filled in by merge). */
  alsoFrom?: string[];
  /** Review state: whether the item moves to the new assistant. */
  keep: boolean;
}

export interface Project {
  name: string;
  status?: string;
}

export interface MemoryExport {
  agent: string;
  exportDate?: string;
  notCovered?: string;
  projects: Project[];
  items: MemoryItem[];
  /** Lines we could not place. Reported to the user, never dropped silently. */
  unparsed: string[];
}

export interface ParseOptions {
  /**
   * Name to record as each item's source. Defaults to the `Agent name:`
   * header, then to "Unknown assistant".
   */
  source?: string;
  /** Prefix for generated item ids, e.g. "A" gives A1, A2, ... */
  idPrefix?: string;
  /** First id number to use. Lets a second paste continue the sequence. */
  startIndex?: number;
}

export interface ExportSummary {
  items: number;
  /** How many distinct sections contain at least one item. */
  sections: number;
  unparsed: number;
  bySection: { section: SectionId; count: number }[];
}
