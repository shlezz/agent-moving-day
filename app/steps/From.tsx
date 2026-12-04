"use client";

import { useT } from "../i18n";
import { OTHER_AGENT_ID } from "../lib/agents";
import { useStore } from "../store";
import { AgentPicker } from "../ui/agent-picker";
import { ActionBar, StepBody } from "../ui/frame";

/** Screen 1. Which assistants know you. Most people pick one. */
export function From() {
  const t = useT();
  const sources = useStore((s) => s.sources);
  const toggleSource = useStore((s) => s.toggleSource);
  const renameSource = useStore((s) => s.renameSource);
  const other = sources.find((s) => s.agentId === OTHER_AGENT_ID);

  return (
    <>
      <StepBody title={t.from.title} lead={t.from.lead}>
        <AgentPicker
          mode="multi"
          legend={t.from.title}
          selected={sources.map((s) => s.agentId)}
          onToggle={toggleSource}
          otherName={other?.name ?? ""}
          onOtherName={(name) => other && renameSource(other.key, name)}
        />
        <p className="mt-10 max-w-[38rem] text-sm text-muted">{t.from.tested}</p>
      </StepBody>
      <ActionBar />
    </>
  );
}
