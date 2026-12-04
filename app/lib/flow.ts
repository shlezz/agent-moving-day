import type { Store, StepId } from "../store";

type FlowState = Pick<Store, "step" | "exportIndex" | "sources" | "exports" | "target">;

/** The screens of this move, in order. Overlaps only exists with 2+ sources. */
export function stepsFor(state: Pick<Store, "sources">): StepId[] {
  const multi = state.sources.length > 1;
  return [
    "start",
    "from",
    "export",
    "review",
    "sensitive",
    ...(multi ? (["overlaps"] as const) : []),
    "to",
    "finish",
  ];
}

function hasExport(state: FlowState, index: number): boolean {
  const source = state.sources[index];
  return !!source && !!state.exports[source.key];
}

/** Whether the current screen has what it needs to move on. */
export function canContinue(state: FlowState): boolean {
  switch (state.step) {
    case "from":
      return state.sources.length > 0 && state.sources.every((s) => s.name.trim() !== "");
    case "export":
      return hasExport(state, state.exportIndex);
    case "to":
      return state.target !== null && state.target.name.trim() !== "";
    case "finish":
      return false;
    default:
      return true;
  }
}

export interface Position {
  step: StepId;
  exportIndex: number;
}

export function nextPosition(state: FlowState): Position | null {
  if (!canContinue(state)) return null;
  if (state.step === "export" && state.exportIndex < state.sources.length - 1) {
    return { step: "export", exportIndex: state.exportIndex + 1 };
  }
  const steps = stepsFor(state);
  const next = steps[steps.indexOf(state.step) + 1];
  if (!next) return null;
  return { step: next, exportIndex: next === "export" ? 0 : state.exportIndex };
}

export function previousPosition(state: FlowState): Position | null {
  if (state.step === "export" && state.exportIndex > 0) {
    return { step: "export", exportIndex: state.exportIndex - 1 };
  }
  const steps = stepsFor(state);
  const at = steps.indexOf(state.step);
  if (at <= 0) return null;
  const prev = steps[at - 1];
  return { step: prev, exportIndex: prev === "export" ? Math.max(0, state.sources.length - 1) : state.exportIndex };
}

/**
 * Whether a screen can be shown with the data we have. Guards a stale link or
 * a browser Back into a screen whose inputs are gone.
 */
export function canEnter(state: FlowState, position: Position): boolean {
  const steps = stepsFor(state);
  if (!steps.includes(position.step)) return false;
  if (position.step === "start" || position.step === "from") return true;
  if (state.sources.length === 0) return false;
  if (position.step === "export") return position.exportIndex < state.sources.length;
  const everyLoaded = state.sources.every((s) => !!state.exports[s.key]);
  if (!everyLoaded) return false;
  if (position.step === "finish") return state.target !== null;
  return true;
}

/** The nearest screen we can actually show, walking backwards. */
export function nearestEnterable(state: FlowState, position: Position): Position {
  if (canEnter(state, position)) return position;
  const steps = stepsFor(state);
  let at = steps.indexOf(position.step);
  if (at < 0) at = steps.length - 1;
  for (let i = at - 1; i >= 0; i--) {
    const candidate: Position = { step: steps[i], exportIndex: 0 };
    if (steps[i] === "export") {
      const firstMissing = state.sources.findIndex((s) => !state.exports[s.key]);
      candidate.exportIndex = firstMissing >= 0 ? firstMissing : 0;
    }
    if (canEnter(state, candidate)) return candidate;
  }
  return { step: "start", exportIndex: 0 };
}

export function toHash(position: Position): string {
  if (position.step === "start") return "";
  if (position.step === "export") return `#export-${position.exportIndex + 1}`;
  return `#${position.step}`;
}

export function fromHash(hash: string): Position | null {
  const value = hash.replace(/^#/, "");
  if (value === "") return { step: "start", exportIndex: 0 };
  const exportMatch = value.match(/^export-(\d+)$/);
  if (exportMatch) return { step: "export", exportIndex: Math.max(0, Number(exportMatch[1]) - 1) };
  const steps: StepId[] = ["from", "review", "sensitive", "overlaps", "to", "finish"];
  return steps.includes(value as StepId) ? { step: value as StepId, exportIndex: 0 } : null;
}
