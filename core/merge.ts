import { defaultKeep } from "./parse";
import type { MemoryExport, MemoryItem, Project, Skill, Tag } from "./types";

/**
 * Merging several exports into one working set.
 *
 * The only thing merged without asking is an exact or near-exact duplicate
 * inside the same section. Everything that needs judgement (cross-language
 * duplicates, conflicts) goes through the reconcile prompt and a card.
 */

/** Text reduced to what matters for "is this the same sentence". */
export function normalizeText(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\p{P}\p{S}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** A sortable number from a date as written. `2026-11` sorts before `2026-11-24`. */
export function dateKey(date: string | undefined): number | null {
  if (!date) return null;
  const m = date.match(/(\d{4})(?:[-/.](\d{1,2}))?(?:[-/.](\d{1,2}))?/);
  if (!m) return null;
  return Number(m[1]) * 10000 + Number(m[2] ?? 0) * 100 + Number(m[3] ?? 0);
}

const TAG_RANK: Record<Tag, number> = { stated: 2, inferred: 1, untagged: 0 };

/** `stated` beats `inferred`, then the newer date wins. Ties keep the first. */
function better(a: MemoryItem, b: MemoryItem): MemoryItem {
  if (TAG_RANK[a.tag] !== TAG_RANK[b.tag]) return TAG_RANK[a.tag] > TAG_RANK[b.tag] ? a : b;
  const da = dateKey(a.date);
  const db = dateKey(b.date);
  if (da !== null && db !== null && da !== db) return da > db ? a : b;
  if (da === null && db !== null) return b;
  return a;
}

export interface MergeOptions {
  /** Export date to write on the merged file. Defaults to the latest one seen. */
  today?: string;
}

export interface MergeResult extends MemoryExport {
  /** Assistants that contributed, in the order given. */
  sources: string[];
  /** How many identical items were folded into another one. */
  duplicatesFolded: number;
}

export function mergeExports(exports: MemoryExport[], options: MergeOptions = {}): MergeResult {
  const sources: string[] = [];
  for (const e of exports) {
    const name = e.items[0]?.source ?? e.agent;
    if (!sources.includes(name)) sources.push(name);
  }

  // Projects: one entry per name, statuses kept side by side when they differ.
  const projects: Project[] = [];
  const projectNames = new Map<string, string>();
  for (const e of exports) {
    for (const p of e.projects) {
      const key = normalizeText(p.name);
      const existingName = projectNames.get(key);
      if (existingName === undefined) {
        projectNames.set(key, p.name);
        projects.push({ ...p });
        continue;
      }
      const existing = projects.find((x) => x.name === existingName)!;
      if (p.status && !existing.status) existing.status = p.status;
      else if (p.status && normalizeText(p.status) !== normalizeText(existing.status ?? "")) {
        existing.status = `${existing.status} / ${p.status}`;
      }
    }
  }

  // Skills: one entry per name. The first "when" line seen is kept.
  const skills: Skill[] = [];
  const skillNames = new Map<string, string>();
  for (const e of exports) {
    for (const s of e.skills ?? []) {
      const key = normalizeText(s.name);
      const existingName = skillNames.get(key);
      if (existingName === undefined) {
        skillNames.set(key, s.name);
        skills.push({ ...s });
        continue;
      }
      const existing = skills.find((x) => x.name === existingName)!;
      if (s.when && !existing.when) existing.when = s.when;
    }
  }

  const items: MemoryItem[] = [];
  const seen = new Map<string, number>();
  let duplicatesFolded = 0;

  for (const e of exports) {
    for (const original of e.items) {
      const item: MemoryItem = { ...original };
      if (item.project) item.project = projectNames.get(normalizeText(item.project)) ?? item.project;
      if (item.skill) item.skill = skillNames.get(normalizeText(item.skill)) ?? item.skill;

      // The same sentence under two different projects or skills is two
      // different items: "Send me the result" can end more than one skill.
      const norm = normalizeText(item.text);
      const group = normalizeText(item.project ?? item.skill ?? "");
      const key = norm ? `${item.section}|${group}|${norm}` : `id|${item.id}`;
      const at = seen.get(key);
      if (at === undefined) {
        seen.set(key, items.length);
        items.push(item);
        continue;
      }

      const first = items[at];
      const winner = better(first, item);
      const loser = winner === first ? item : first;
      const alsoFrom = new Set([...(first.alsoFrom ?? []), ...(item.alsoFrom ?? []), loser.source]);
      alsoFrom.delete(winner.source);
      const merged: MemoryItem = { ...winner };
      if (alsoFrom.size > 0) merged.alsoFrom = [...alsoFrom];
      else delete merged.alsoFrom;
      // If either copy was flagged as possibly someone else's, keep the flag.
      merged.maybeOther = first.maybeOther || item.maybeOther;
      merged.keep = defaultKeep(merged);
      items[at] = merged;
      duplicatesFolded++;
    }
  }

  const dates = exports.map((e) => e.exportDate).filter((d): d is string => !!d);
  const latest = dates.sort((a, b) => (dateKey(a) ?? 0) - (dateKey(b) ?? 0)).at(-1);

  const notes = exports
    .filter((e) => e.notCovered)
    .map((e) => (exports.length > 1 ? `${e.items[0]?.source ?? e.agent}: ${e.notCovered}` : e.notCovered!));

  const exportDate = options.today ?? latest;

  return {
    agent: sources.length > 1 ? `merged (${sources.join(", ")})` : (sources[0] ?? "Unknown assistant"),
    ...(exportDate ? { exportDate } : {}),
    ...(notes.length > 0 ? { notCovered: notes.join("; ") } : {}),
    projects,
    skills,
    items,
    unparsed: exports.flatMap((e) => e.unparsed),
    sources,
    duplicatesFolded,
  };
}

/**
 * Add a later paste (a fix-up or gap-check reply) to an export that is
 * already loaded. Items are appended. Header fields are only filled in when
 * they were missing.
 */
export function appendToExport(
  base: MemoryExport,
  extra: MemoryExport,
  options: { replaceUnparsed?: boolean } = {},
): MemoryExport {
  const projects = base.projects.map((p) => ({ ...p }));
  for (const p of extra.projects) {
    const existing = projects.find((x) => normalizeText(x.name) === normalizeText(p.name));
    if (!existing) projects.push({ ...p });
    else if (!existing.status && p.status) existing.status = p.status;
  }
  const skills = (base.skills ?? []).map((s) => ({ ...s }));
  for (const s of extra.skills ?? []) {
    const existing = skills.find((x) => normalizeText(x.name) === normalizeText(s.name));
    if (!existing) skills.push({ ...s });
    else if (!existing.when && s.when) existing.when = s.when;
  }
  return {
    agent: base.agent,
    exportDate: base.exportDate ?? extra.exportDate,
    notCovered: base.notCovered ?? extra.notCovered,
    projects,
    skills,
    items: [...base.items, ...extra.items],
    unparsed: options.replaceUnparsed ? extra.unparsed : [...base.unparsed, ...extra.unparsed],
  };
}

/** What the user changed during review, kept apart from the parsed data. */
export interface ItemEdit {
  keep?: boolean;
  text?: string;
}

export function applyEdits(items: MemoryItem[], edits: Record<string, ItemEdit>): MemoryItem[] {
  return items.map((item) => {
    const edit = edits[item.id];
    if (!edit) return item;
    return {
      ...item,
      ...(edit.keep !== undefined ? { keep: edit.keep } : {}),
      ...(edit.text !== undefined ? { text: edit.text } : {}),
    };
  });
}
