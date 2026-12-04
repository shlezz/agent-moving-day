"use client";

import { useId } from "react";
import { useT } from "../i18n";
import { AGENTS, OTHER_AGENT_ID } from "../lib/agents";
import { CheckIcon } from "./icons";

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
          (agent) => {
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
                {on ? <CheckIcon size={17} /> : null}
                <span dir="auto">{agent.name}</span>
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
