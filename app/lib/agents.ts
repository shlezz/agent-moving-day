import data from "@/agents/agents.json";

export interface Agent {
  id: string;
  name: string;
  /** File name of the product's own icon in /public/agents. */
  icon?: string;
  /** Where to open the assistant, when it has a web address. */
  url?: string;
  /** True only when the export prompt has been run against it for real. */
  verified: boolean;
  /** A one-line note for this assistant. Only written from observed behaviour. */
  tip?: { en: string; he: string };
}

export const AGENTS: Agent[] = data;

/** Id used for an assistant the user names themselves. */
export const OTHER_AGENT_ID = "other";

export function findAgent(id: string): Agent | undefined {
  return AGENTS.find((a) => a.id === id);
}
