"use client";

import { del, get, set } from "idb-keyval";
import { useMemo, useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import {
  appendToExport,
  applyEdits,
  mergeExports,
  pairKey,
  parse,
  parseReconcileReply,
  SENSITIVE_SECTION,
  type ItemEdit,
  type MemoryExport,
  type MemoryItem,
  type MergeResult,
  type ReconcilePair,
} from "@/core";
import { todayISO } from "./lib/files";

/**
 * The single store. Everything the user pastes or decides lives here and is
 * persisted to IndexedDB in this browser only. `wipe()` removes all of it.
 */

export type StepId =
  | "start"
  | "from"
  | "export"
  | "review"
  | "sensitive"
  | "overlaps"
  | "to"
  | "finish";

export interface Source {
  /** Short letter used as the id prefix of this source's items: A, B, C... */
  key: string;
  agentId: string;
  name: string;
}

export type Decision = "a" | "b" | "both";

export interface ReconcileState {
  pairs: ReconcilePair[];
  ignored: number;
  decisions: Record<string, Decision>;
}

export interface Target {
  agentId: string;
  name: string;
}

interface Data {
  step: StepId;
  /** Which source the Export screen is showing. */
  exportIndex: number;
  sources: Source[];
  exports: Record<string, MemoryExport>;
  edits: Record<string, ItemEdit>;
  reconcile: ReconcileState | null;
  target: Target | null;
  /** True once the final prompt was copied. */
  finished: boolean;
}

interface Actions {
  goTo: (step: StepId, exportIndex?: number) => void;
  toggleSource: (agentId: string, name: string) => void;
  renameSource: (key: string, name: string) => void;
  removeSource: (key: string) => void;
  /** Parse a pasted export. Returns how many items were found. */
  loadExport: (key: string, text: string) => number;
  /** Parse a follow-up reply and add its items. Returns how many were added. */
  addToExport: (key: string, text: string, replaceUnparsed: boolean) => number;
  clearExport: (key: string) => void;
  setKeep: (ids: string[], keep: boolean) => void;
  setText: (id: string, text: string) => void;
  /** Read the reply to the reconcile prompt. Returns how many pairs were found. */
  loadReconcileReply: (reply: string, knownIds: string[]) => number;
  clearReconcile: () => void;
  decide: (pair: ReconcilePair, decision: Decision | null) => void;
  setTarget: (target: Target | null) => void;
  setFinished: (finished: boolean) => void;
  startOver: () => void;
  wipe: () => Promise<void>;
}

export type Store = Data & Actions;

const initial: Data = {
  step: "start",
  exportIndex: 0,
  sources: [],
  exports: {},
  edits: {},
  reconcile: null,
  target: null,
  finished: false,
};

const DB_KEY = "agent-moving-day";
const ACTIVE_FLAG = "amd:active";
export const PREFS_KEY = "amd:prefs";

/** IndexedDB, with a quiet in-memory fallback when the browser blocks it. */
const memoryFallback = new Map<string, string>();
const idbStorage: StateStorage = {
  getItem: async (name) => {
    try {
      return (await get<string>(name)) ?? null;
    } catch {
      return memoryFallback.get(name) ?? null;
    }
  },
  setItem: async (name, value) => {
    try {
      await set(name, value);
    } catch {
      memoryFallback.set(name, value);
    }
  },
  removeItem: async (name) => {
    memoryFallback.delete(name);
    try {
      await del(name);
    } catch {
      // Nothing stored, nothing to remove.
    }
  },
};

function nextKey(sources: Source[]): string {
  const used = new Set(sources.map((s) => s.key));
  for (let i = 0; i < 26; i++) {
    const letter = String.fromCharCode(65 + i);
    if (!used.has(letter)) return letter;
  }
  return `Z${sources.length}`;
}

function nextIndex(memory: MemoryExport | undefined): number {
  if (!memory) return 1;
  return memory.items.reduce((max, i) => Math.max(max, Number(i.id.replace(/^\D+/, "")) || 0), 0) + 1;
}

function withoutSourceEdits(edits: Record<string, ItemEdit>, key: string): Record<string, ItemEdit> {
  const prefix = new RegExp(`^${key}\\d+$`);
  return Object.fromEntries(Object.entries(edits).filter(([id]) => !prefix.test(id)));
}

export const useStore = create<Store>()(
  persist(
    (setState, getState) => ({
      ...initial,

      goTo: (step, exportIndex) =>
        setState((s) => ({ step, exportIndex: exportIndex ?? s.exportIndex })),

      toggleSource: (agentId, name) =>
        setState((s) => {
          const existing = s.sources.find((x) => x.agentId === agentId);
          if (!existing) {
            return { sources: [...s.sources, { key: nextKey(s.sources), agentId, name }] };
          }
          const exports = { ...s.exports };
          delete exports[existing.key];
          return {
            sources: s.sources.filter((x) => x.key !== existing.key),
            exports,
            edits: withoutSourceEdits(s.edits, existing.key),
            reconcile: null,
            exportIndex: 0,
          };
        }),

      renameSource: (key, name) =>
        setState((s) => {
          const memory = s.exports[key];
          return {
            sources: s.sources.map((x) => (x.key === key ? { ...x, name } : x)),
            exports: memory
              ? { ...s.exports, [key]: { ...memory, items: memory.items.map((i) => ({ ...i, source: name })) } }
              : s.exports,
          };
        }),

      removeSource: (key) =>
        setState((s) => {
          const exports = { ...s.exports };
          delete exports[key];
          const sources = s.sources.filter((x) => x.key !== key);
          return {
            sources,
            exports,
            edits: withoutSourceEdits(s.edits, key),
            reconcile: null,
            exportIndex: Math.min(s.exportIndex, Math.max(0, sources.length - 1)),
          };
        }),

      loadExport: (key, text) => {
        const source = getState().sources.find((x) => x.key === key);
        if (!source) return 0;
        const memory = parse(text, { source: source.name, idPrefix: key });
        if (memory.items.length === 0) return 0;
        setState((s) => ({
          exports: { ...s.exports, [key]: memory },
          edits: withoutSourceEdits(s.edits, key),
          reconcile: null,
        }));
        return memory.items.length;
      },

      addToExport: (key, text, replaceUnparsed) => {
        const state = getState();
        const source = state.sources.find((x) => x.key === key);
        const base = state.exports[key];
        if (!source || !base) return 0;
        const extra = parse(text, { source: source.name, idPrefix: key, startIndex: nextIndex(base) });
        if (extra.items.length === 0) return 0;
        setState((s) => ({
          exports: { ...s.exports, [key]: appendToExport(base, extra, { replaceUnparsed }) },
          reconcile: null,
        }));
        return extra.items.length;
      },

      clearExport: (key) =>
        setState((s) => {
          const exports = { ...s.exports };
          delete exports[key];
          return { exports, edits: withoutSourceEdits(s.edits, key), reconcile: null };
        }),

      setKeep: (ids, keep) =>
        setState((s) => {
          const edits = { ...s.edits };
          for (const id of ids) edits[id] = { ...edits[id], keep };
          return { edits };
        }),

      setText: (id, text) =>
        setState((s) => ({ edits: { ...s.edits, [id]: { ...s.edits[id], text } } })),

      loadReconcileReply: (reply, knownIds) => {
        const result = parseReconcileReply(reply, knownIds);
        setState({ reconcile: { pairs: result.pairs, ignored: result.ignored, decisions: {} } });
        return result.pairs.length;
      },

      clearReconcile: () => setState({ reconcile: null }),

      decide: (pair, decision) =>
        setState((s) => {
          if (!s.reconcile) return {};
          const key = pairKey(pair.a, pair.b);
          const decisions = { ...s.reconcile.decisions };
          const edits = { ...s.edits };
          if (decision === null) {
            delete decisions[key];
            edits[pair.a] = { ...edits[pair.a], keep: true };
            edits[pair.b] = { ...edits[pair.b], keep: true };
          } else {
            decisions[key] = decision;
            edits[pair.a] = { ...edits[pair.a], keep: decision !== "b" };
            edits[pair.b] = { ...edits[pair.b], keep: decision !== "a" };
          }
          return { reconcile: { ...s.reconcile, decisions }, edits };
        }),

      setTarget: (target) => setState({ target }),

      setFinished: (finished) => setState({ finished }),

      startOver: () => setState({ ...initial }),

      wipe: async () => {
        setState({ ...initial });
        await useStore.persist.clearStorage();
        try {
          window.localStorage.removeItem(ACTIVE_FLAG);
          window.localStorage.removeItem(PREFS_KEY);
        } catch {
          // Storage is blocked, so there was nothing there.
        }
        delete document.documentElement.dataset.theme;
      },
    }),
    {
      name: DB_KEY,
      version: 1,
      storage: createJSONStorage(() => idbStorage),
      partialize: (s): Data => ({
        step: s.step,
        exportIndex: s.exportIndex,
        sources: s.sources,
        exports: s.exports,
        edits: s.edits,
        reconcile: s.reconcile,
        target: s.target,
        finished: s.finished,
      }),
    },
  ),
);

// A tiny flag, holding no data, that lets the page avoid flashing the Start
// screen before a saved move is restored. See the inline script in the layout.
if (typeof window !== "undefined") {
  useStore.subscribe((s) => {
    try {
      if (s.step === "start") window.localStorage.removeItem(ACTIVE_FLAG);
      else window.localStorage.setItem(ACTIVE_FLAG, "1");
    } catch {
      // Storage is blocked. The flash is cosmetic.
    }
  });
}

/** True once the saved state (if any) has been read from IndexedDB. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    (notify) => useStore.persist.onFinishHydration(notify),
    () => useStore.persist.hasHydrated(),
    () => false,
  );
}

/** The merged working set: every loaded export, with the user's edits applied. */
export function useMemory(): MergeResult {
  const sources = useStore((s) => s.sources);
  const exports = useStore((s) => s.exports);
  const edits = useStore((s) => s.edits);
  const merged = useMemo(() => {
    const loaded = sources.map((s) => exports[s.key]).filter((e): e is MemoryExport => !!e);
    return mergeExports(loaded, { today: todayISO() });
  }, [sources, exports]);
  return useMemo(() => ({ ...merged, items: applyEdits(merged.items, edits) }), [merged, edits]);
}

export function isSensitive(item: MemoryItem): boolean {
  return item.section === SENSITIVE_SECTION;
}

/** Sources that have an export loaded, in selection order. */
export function loadedSources(state: Pick<Data, "sources" | "exports">): Source[] {
  return state.sources.filter((s) => !!state.exports[s.key]);
}
