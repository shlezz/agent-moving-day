"use client";

import { useT } from "../i18n";
import { stepsFor } from "../lib/flow";
import { useStore, type StepId } from "../store";
import { markNavigated } from "./frame";
import { CheckIcon } from "./icons";

/**
 * Where you are in the move. Every step is named, the current one stands
 * out, and a finished step can be clicked to go back to it. On a narrow
 * screen it folds into "Step 3 of 7", the step's name and a row of dots.
 */
export function Stepper() {
  const t = useT();
  const step = useStore((s) => s.step);
  const sources = useStore((s) => s.sources);
  const goTo = useStore((s) => s.goTo);

  // The Start screen is the front door, not a step of the move.
  const steps: StepId[] = stepsFor({ sources }).filter((s) => s !== "start");
  const at = steps.indexOf(step);
  if (at < 0) return null;

  const go = (to: StepId) => {
    markNavigated();
    goTo(to, to === "export" ? 0 : undefined);
  };

  return (
    <nav aria-label={t.common.progress} className="no-print mx-auto w-full max-w-[64rem] px-5 pt-2 sm:px-8" data-testid="stepper">
      {/* Narrow screens */}
      <div className="flex items-center justify-between gap-4 lg:hidden">
        <p className="text-sm">
          <span className="text-muted">{t.stepOf(at + 1, steps.length)}</span>{" "}
          <span className="ms-1 font-bold">{t.steps[step]}</span>
        </p>
        <ol className="flex items-center gap-1.5" aria-hidden="true">
          {steps.map((s, i) => (
            <li
              key={s}
              className={`h-2 rounded-full ${i === at ? "w-6 bg-mark" : i < at ? "w-2 bg-accent" : "w-2 bg-line"}`}
            />
          ))}
        </ol>
      </div>

      {/* Wide screens */}
      <ol className="hidden items-center lg:flex">
        {steps.map((s, i) => {
          const state = i < at ? "done" : i === at ? "current" : "todo";
          const dot = (
            <span
              className={`grid size-7 flex-none place-items-center rounded-full text-[0.8125rem] font-bold tabular-nums ${
                state === "current"
                  ? "bg-mark text-on-mark"
                  : state === "done"
                    ? "bg-ink text-paper"
                    : "border-[1.5px] border-line-strong text-muted"
              }`}
              aria-hidden="true"
            >
              {state === "done" ? <CheckIcon size={15} /> : i + 1}
            </span>
          );
          const label = (
            <span className={`text-sm ${state === "current" ? "font-bold" : state === "todo" ? "text-muted" : ""}`}>
              {t.steps[s]}
            </span>
          );
          return (
            <li key={s} className={`flex items-center ${i > 0 ? "flex-1" : ""}`} data-step-state={state}>
              {i > 0 ? (
                <span
                  className={`mx-2.5 h-[2px] min-w-4 flex-1 rounded-full ${i <= at ? "bg-accent" : "bg-line"}`}
                  aria-hidden="true"
                />
              ) : null}
              {state === "done" ? (
                <button
                  type="button"
                  onClick={() => go(s)}
                  className="flex items-center gap-2 rounded-full py-1 pe-1 hover:underline"
                  data-testid={`step-${s}`}
                >
                  {dot}
                  {label}
                </button>
              ) : (
                <span
                  className="flex items-center gap-2 py-1"
                  {...(state === "current" ? { "aria-current": "step" as const } : {})}
                >
                  {dot}
                  {label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
