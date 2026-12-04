import type { SectionId } from "./types";

export interface SectionDef {
  id: SectionId;
  /** Canonical heading text, without the number. */
  title: string;
  /**
   * Lower-case keywords used to recognise a renamed heading.
   * Checked in the order of SECTION_MATCH_ORDER, so more specific
   * sections win over broader ones.
   */
  keywords: string[];
  /**
   * Durable sections hold long-lived facts. Sections 7 and 8 hold
   * everything currently active instead.
   */
  durable: boolean;
}

export const SECTIONS: SectionDef[] = [
  {
    id: 1,
    title: "Profile",
    keywords: ["profile", "about me", "identity", "פרופיל"],
    durable: true,
  },
  {
    id: 2,
    title: "Interests and personal preferences",
    keywords: ["interest", "hobbies", "personal preference", "taste", "תחומי עניין", "העדפות אישיות"],
    durable: true,
  },
  {
    id: 3,
    title: "Communication preferences",
    keywords: ["communicat", "writing style", "תקשורת"],
    durable: true,
  },
  {
    id: 4,
    title: "Projects",
    keywords: ["project", "פרויקט", "פרוייקט"],
    durable: true,
  },
  {
    id: 5,
    title: "People",
    keywords: ["people", "contacts", "relationships", "family and friends", "אנשים"],
    durable: true,
  },
  {
    id: 6,
    title: "Tools and accounts I use",
    keywords: ["tool", "account", "apps", "software", "כלים", "חשבונות"],
    durable: true,
  },
  {
    id: 7,
    title: "Routines and standing responsibilities",
    keywords: ["routine", "standing", "responsibilit", "recurring", "שגרות", "שגרה"],
    durable: false,
  },
  {
    id: 8,
    title: "Open commitments",
    keywords: ["commitment", "open task", "open item", "to-do", "todo", "התחייבויות"],
    durable: false,
  },
  {
    id: 9,
    title: "Rules and boundaries",
    keywords: ["rule", "boundar", "constraint", "כללים", "גבולות"],
    durable: true,
  },
  {
    id: 10,
    title: "Sensitive",
    keywords: ["sensitive", "confidential", "רגיש"],
    durable: true,
  },
  {
    id: 11,
    title: "Skills and workflows",
    keywords: ["skill", "workflow", "playbook", "automation", "כישורים", "תהליכי עבודה"],
    durable: true,
  },
];

export const OTHER_SECTION_TITLE = "Other";

/** All section ids in file order, with 'other' last. */
export const SECTION_ORDER: SectionId[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, "other"];

/**
 * Keyword matching order. "Communication preferences" must be tried before
 * "Interests and personal preferences", and Sensitive before the rest, so a
 * heading like "Sensitive: health and people" lands in the right place.
 */
const SECTION_MATCH_ORDER: SectionId[] = [10, 11, 3, 8, 7, 9, 4, 5, 6, 2, 1];

const byId = new Map<SectionId, SectionDef>(SECTIONS.map((s) => [s.id, s]));

export function sectionTitle(id: SectionId): string {
  return id === "other" ? OTHER_SECTION_TITLE : byId.get(id)!.title;
}

/** `## 4. Projects` for numbered sections, `## 12. Other` for the catch-all. */
export function sectionHeading(id: SectionId): string {
  return id === "other" ? `## 12. ${OTHER_SECTION_TITLE}` : `## ${id}. ${sectionTitle(id)}`;
}

/**
 * Work out which section a heading refers to.
 * Leading number first (1..11), then keywords. Returns null when nothing fits.
 */
export function matchSection(heading: string): SectionId | null {
  const text = heading.trim();

  const numbered = text.match(/^(\d{1,2})\s*(?:[.):\-–—]|\s)\s*/);
  if (numbered) {
    // Files written before v0.4 used "## 11. Other" for the catch-all.
    if (text.slice(numbered[0].length).trim().toLowerCase() === OTHER_SECTION_TITLE.toLowerCase()) return null;
    const n = Number(numbered[1]);
    if (n >= 1 && n <= 11) return n as SectionId;
  }

  return matchSectionByKeyword(text);
}

export function matchSectionByKeyword(heading: string): SectionId | null {
  const lower = heading.toLowerCase();
  for (const id of SECTION_MATCH_ORDER) {
    const def = byId.get(id)!;
    if (def.keywords.some((k) => lower.includes(k))) return id;
  }
  return null;
}
