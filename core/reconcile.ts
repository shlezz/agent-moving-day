import { dateKey } from "./merge";
import { sectionTitle } from "./sections";
import type { MemoryItem } from "./types";

/**
 * Reconciling several sources.
 *
 * The app never judges meaning itself. It hands the user a prompt listing
 * every item with an ID, the user runs it in an assistant, and this module
 * reads the reply. Malformed lines and unknown IDs are ignored.
 */

export type PairKind = "duplicate" | "conflict";

export interface ReconcilePair {
  kind: PairKind;
  /** Item ids, in the order the assistant gave them. */
  a: string;
  b: string;
  /** For conflicts: a few words on what differs. */
  note?: string;
}

export interface ReconcileResult {
  pairs: ReconcilePair[];
  /** Lines that looked like an answer but could not be used. */
  ignored: number;
}

/** The `{{items_with_ids}}` block of the reconcile prompt. */
export function formatItemsWithIds(items: MemoryItem[]): string {
  return items
    .map((i) => `${i.id} | ${sectionTitle(i.section)} | ${i.text.replace(/\s*[\r\n]+\s*/g, " ")}`)
    .join("\n");
}

const ID = "([A-Za-z]{1,3}\\d{1,5})";
const LINE = new RegExp(
  `^[\\W\\d]*(DUPLICATES?|CONFLICTS?)\\b[\\s:]*${ID}[\\s,;&+]+(?:and\\s+|vs\\.?\\s+)?${ID}\\s*(?:[|:\\-–—]\\s*(.*))?$`,
  "i",
);

/** A stable key for a pair, whichever order the ids come in. */
export function pairKey(a: string, b: string): string {
  return [a, b].sort().join("~");
}

export function parseReconcileReply(reply: string, knownIds: Iterable<string>): ReconcileResult {
  const known = new Map<string, string>();
  for (const id of knownIds) known.set(id.toUpperCase(), id);

  const pairs: ReconcilePair[] = [];
  const seen = new Set<string>();
  let ignored = 0;

  for (const raw of reply.split(/\r\n|\r|\n/)) {
    // Assistants like to decorate ids: `A1`, <A1>, [A1], **A1**.
    const line = raw.replace(/[`<>\[\]()*_]/g, " ").trim();
    if (!line) continue;

    const m = line.match(LINE);
    if (!m) {
      if (/^[\W\d]*(duplicate|conflict)/i.test(line)) ignored++;
      continue;
    }

    const a = known.get(m[2].toUpperCase());
    const b = known.get(m[3].toUpperCase());
    if (!a || !b || a === b) {
      ignored++;
      continue;
    }

    const key = pairKey(a, b);
    if (seen.has(key)) continue;
    seen.add(key);

    const kind: PairKind = m[1].toLowerCase().startsWith("dup") ? "duplicate" : "conflict";
    const note = m[4]?.trim();
    pairs.push({ kind, a, b, ...(kind === "conflict" && note ? { note } : {}) });
  }

  return { pairs, ignored };
}

/**
 * The default to suggest on a card: `stated` over `inferred`, then newer
 * over older. Only ever a suggestion. The user confirms every card.
 */
export function suggestKeep(a: MemoryItem, b: MemoryItem): "a" | "b" | null {
  if (a.tag !== b.tag) {
    if (a.tag === "stated") return "a";
    if (b.tag === "stated") return "b";
  }
  const da = dateKey(a.date);
  const db = dateKey(b.date);
  if (da !== null && db !== null && da !== db) return da > db ? "a" : "b";
  return null;
}
