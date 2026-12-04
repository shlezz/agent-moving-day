"use client";

import { useMemo } from "react";
import { fillPrompt, pairKey, serialize, summarize } from "@/core";
import { useContent } from "../i18n";
import { useMemory, useStore } from "../store";

/**
 * Everything the last two screens hand over: the memory file and the two
 * import prompts, built from what the user kept.
 */
export function useOutput() {
  const { prompts, overlapNote } = useContent();
  const memory = useMemory();
  const reconcile = useStore((s) => s.reconcile);

  return useMemo(() => {
    const kept = memory.items.filter((i) => i.keep && i.text.trim() !== "");
    const summary = summarize({ items: kept, unparsed: [] });
    const file = serialize(memory);

    // With several sources, the new assistant is told to ask about anything
    // the user did not settle: a skipped step, an open card, or "keep both".
    const unsettled =
      memory.sources.length > 1 &&
      (!reconcile ||
        reconcile.pairs.some((p) => {
          const decision = reconcile.decisions[pairKey(p.a, p.b)];
          return !decision || decision === "both";
        }));

    return {
      file,
      itemCount: summary.items,
      sectionCount: summary.sections,
      dryRunPrompt: fillPrompt(prompts.importDryRun, { overlap_note: unsettled ? overlapNote : undefined }),
      commitPrompt: fillPrompt(prompts.importCommit, { export_date: memory.exportDate ?? "" }),
    };
  }, [memory, reconcile, prompts, overlapNote]);
}
