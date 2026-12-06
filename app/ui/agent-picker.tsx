"use client";

import { useId } from "react";
import { useT } from "../i18n";
import { AGENTS, OTHER_AGENT_ID } from "../lib/agents";
import { CheckIcon } from "./icons";

/** Soft tints from the palette. Charcoal letters read well on all of them. */
const TINTS = ["#e9a34d", "#ebc99b", "#e3a57c", "#cfc58f"];

/**
 * Two letters that tell the assistants apart at a glance: "CG" for ChatGPT,
 * "Cl" for Claude, "CC" for Claude Code.
 */
export function monogram(name: string): string {
  const capitals = name.replace(/[^\p{Lu}]/gu, "");
  if (capitals.length >= 2) return capitals.slice(0, 2);
  const letters = name.replace(/[^\p{L}\p{N}]/gu, "");
  return letters.slice(0, 2);
}

/**
 * A small round badge for an assistant. These are monograms, not the
 * products' own logos: those are trademarks of their owners.
 */
function AgentBadge({ name, index, plus }: { name: string; index: number; plus?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="-ms-1.5 grid size-7 flex-none place-items-center rounded-full text-[0.75rem] font-bold leading-none tracking-tight"
      style={{ background: plus ? "transparent" : TINTS[index % TINTS.length], color: plus ? "inherit" : "#3d3027" }}
    >
      {plus ? <span className="text-lg font-semibold">+</span> : monogram(name)}
    </span>
  );
}

/**
 * Chips for the known assistants plus "Other", which reveals a name field.
 * Used for both "Where from?" (pick several) and "Where to?" (pick one).
 */
export function AgentPicker({
  mode,
  selected,
  onToggle,
  otherName,
  onOtherName,
  legend,
  exclude = [],
}: {
  mode: "multi" | "single";
  /** Ids of the selected assistants. */
  selected: string[];
  onToggle: (agentId: string, name: string) => void;
  otherName: string;
  onOtherName: (name: string) => void;
  legend: string;
  exclude?: string[];
}) {
  const t = useT();
  const inputId = useId();
  const otherOn = selected.includes(OTHER_AGENT_ID);
  const agents = AGENTS.filter((a) => !exclude.includes(a.id));
  const single = mode === "single";

  return (
    <div>
      <div
        role={single ? "radiogroup" : "group"}
        aria-label={legend}
        className="flex flex-wrap gap-2.5"
      >
        {[...agents.map((a) => ({ id: a.id, name: a.name })), { id: OTHER_AGENT_ID, name: t.common.other }].map(
          (agent, index) => {
            const on = selected.includes(agent.id);
            return (
              <button
                key={agent.id}
                type="button"
                className="chip"
                data-agent={agent.id}
                {...(single ? { role: "radio", "aria-checked": on } : { "aria-pressed": on })}
                onClick={() =>
                  onToggle(agent.id, agent.id === OTHER_AGENT_ID ? otherName : agent.name)
                }
              >
                <AgentBadge name={agent.name} index={index} plus={agent.id === OTHER_AGENT_ID} />
                <span dir="auto">{agent.name}</span>
                {on ? <CheckIcon size={17} /> : null}
              </button>
            );
          },
        )}
      </div>

      {otherOn ? (
        <div className="mt-6 max-w-sm">
          <label htmlFor={inputId} className="mb-2 block text-base font-semibold">
            {t.from.otherLabel}
          </label>
          <input
            id={inputId}
            type="text"
            dir="auto"
            className="field"
            value={otherName}
            placeholder={t.from.otherPlaceholder}
            autoComplete="off"
            autoFocus
            maxLength={60}
            onChange={(e) => onOtherName(e.target.value)}
          />
        </div>
      ) : null}
    </div>
  );
}
